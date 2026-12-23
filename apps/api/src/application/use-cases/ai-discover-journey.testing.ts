import { ConfigService } from '@nestjs/config';
import { AiGenerationSchema, AiSessionStateSchema } from '@melofuse/contracts';
import type {
  RefinementInterpretation,
  UnsupportedConstraint,
} from '@melofuse/contracts/ai-service';
import {
  toAiGenerationResponse,
  toAiSessionStateResponse,
} from '@/application/dto/ai-generation-response.dto';
import { AiAttemptRegistry } from '@/application/services/ai-attempt-registry';
import { AiIntentResolver } from '@/application/services/ai-intent-resolver.service';
import { AiRefinementCandidateBuilder } from '@/application/services/ai-refinement-candidate.service';
import { CreationUsageRecorder } from '@/application/services/creation-usage-recorder.service';
import {
  clarificationOptionId,
  type AiClarificationOption,
  type AiIntent,
} from '@/domain/ai/ai-intent';
import type { UsageStatsRepositoryPort } from '@/domain/repositories/usage-stats.repository.port';
import { RedisAiSessionRepository } from '@/infrastructure/ai/redis-ai-session.repository';
import { RedisCacheService } from '@/infrastructure/cache/redis-cache.service';
import { toDurableGeneration } from '@/infrastructure/persistence/durable-recipe';
import { AnswerAiClarificationUseCase } from './answer-ai-clarification.use-case';
import { ApplyAiRefinementUseCase } from './apply-ai-refinement.use-case';
import { CreateAiSessionUseCase } from './create-ai-session.use-case';
import { GenerateAiPlaylistUseCase } from './generate-ai-playlist.use-case';
import { GeneratePlaylistUseCase } from './generate-playlist.use-case';
import { createWorld, numbered, titles } from './generation-harness.testing';
import { ProposeAiRefinementUseCase } from './propose-ai-refinement.use-case';
import { unavailableConnection } from './spotify-preview-world.testing';

const USER_ID = 'user-1';
export const SEEDS = ['Alpha', 'Bravo', 'Delta', 'Echo', 'Zulu'];
const NO_CHANGES = { add: [], remove: [] };
const NEIGHBORS_PER_SEED = 4;
const CHART_SIZE = 8;

export const neighbors = (seed: string, count = NEIGHBORS_PER_SEED) =>
  numbered(`${seed} Neighbor`, count);
export const bandOf = (seed: string) => `${seed} Band`;
export const anthemOf = (seed: string) => `${seed} Anthem`;
const similarSongArtists = (seed: string) => numbered(`${seed} Voice`, 12);
export const songSeeds = (seeds: readonly string[]) =>
  seeds.map((seed) => ({ title: anthemOf(seed), artist: bandOf(seed) }));

export function intent(overrides: Partial<AiIntent> = {}): AiIntent {
  return {
    kind: 'discover_artist',
    artists: [],
    genres: [],
    seedTracks: [],
    filters: {
      region: null,
      femaleVocals: false,
      releaseRange: null,
      excludeLive: false,
    },
    targetTrackCount: 10,
    targetDurationMinutes: null,
    mood: null,
    popularity: null,
    orderMode: null,
    excludeArtists: [],
    excludeTracks: [],
    unsupportedConstraints: [],
    ...overrides,
  };
}

type Patch = Extract<
  RefinementInterpretation,
  { outcome: 'interpreted' }
>['patch'];

export function refinementOf(
  patch: Partial<Patch>,
  options: {
    firstTracks?: number;
    keptArtists?: string[];
    unsupported?: UnsupportedConstraint[];
  } = {},
): RefinementInterpretation {
  return {
    outcome: 'interpreted',
    patch: {
      kind: null,
      artists: NO_CHANGES,
      genres: NO_CHANGES,
      seedTracks: NO_CHANGES,
      filters: {
        region: null,
        femaleVocals: null,
        releaseRange: null,
        excludeLive: null,
      },
      targetTrackCount: null,
      targetDurationMinutes: null,
      mood: null,
      popularity: null,
      orderMode: null,
      excludeArtists: NO_CHANGES,
      excludeTracks: NO_CHANGES,
      ...patch,
    },
    preservation: {
      firstTracks:
        options.firstTracks === undefined
          ? null
          : { operation: 'set', value: options.firstTracks },
      positions: { add: [], remove: [] },
      artists: { add: options.keptArtists ?? [], remove: [] },
    },
    unsupportedConstraints: options.unsupported ?? [],
  };
}

export function createJourney(
  initial: AiIntent,
  { neighborCount = NEIGHBORS_PER_SEED, chartSize = CHART_SIZE } = {},
) {
  const similarTo = (seed: string) => neighbors(seed, neighborCount);
  const catalog = createWorld({
    artists: SEEDS,
    similarArtists: SEEDS.flatMap(similarTo),
    artistCharts: Object.fromEntries(
      [...SEEDS, ...SEEDS.flatMap(similarTo)].map((name) => [
        name,
        titles(name, chartSize),
      ]),
    ),
  });
  catalog.discovery.getSimilarArtists.mockImplementation(((seed: string) =>
    Promise.resolve(
      similarTo(seed).map((name) => ({ name, match: 1 })),
    )) as never);
  for (const seed of SEEDS) {
    catalog.track(bandOf(seed), anthemOf(seed));
    for (const artist of similarSongArtists(seed)) {
      catalog.track(artist, `${artist} Tune`);
    }
  }
  catalog.discovery.getSimilarTracks.mockImplementation(((
    _artist: string,
    title: string,
  ) => {
    const seed = SEEDS.find((name) => anthemOf(name) === title);
    return Promise.resolve(
      similarSongArtists(seed ?? '').map((artistName, index) => ({
        artistName,
        name: `${artistName} Tune`,
        match: 1,
        playcount: 1_000 - index,
      })),
    );
  }) as never);

  const sessions = new RedisAiSessionRepository(
    new RedisCacheService(unavailableConnection(), 'memory'),
  );
  const resolver = new AiIntentResolver({ forMarket: () => catalog.catalog });
  const generator = new GeneratePlaylistUseCase(
    catalog.artistMix,
    catalog.genreMix,
    catalog.discover,
  );
  const execute = jest.spyOn(generator, 'execute');
  const recordCreation = jest.fn<
    Promise<void>,
    Parameters<UsageStatsRepositoryPort['recordCreation']>
  >(() => Promise.resolve());
  const usage = new CreationUsageRecorder({
    recordCreation,
  } as unknown as UsageStatsRepositoryPort);
  const attempts = new AiAttemptRegistry();
  const create = new CreateAiSessionUseCase(
    {
      interpretIntent: () =>
        Promise.resolve({
          promptVersion: 'intent-v9',
          result: { outcome: 'interpreted', intent: initial },
        }),
    },
    sessions,
  );
  const generate = new GenerateAiPlaylistUseCase(
    sessions,
    resolver,
    generator,
    attempts,
    usage,
  );
  const planRefinement = jest.fn();
  const propose = new ProposeAiRefinementUseCase(
    sessions,
    { planRefinement },
    new AiRefinementCandidateBuilder(resolver, generator, catalog.discovery),
    attempts,
    new ConfigService({}),
  );
  const apply = new ApplyAiRefinementUseCase(sessions, usage);
  const answer = new AnswerAiClarificationUseCase(sessions);
  const options = { transferEnabled: false };

  const interpret = async () => {
    const { token, session } = await create.execute({
      prompt: 'something like these',
      userId: USER_ID,
    });
    return {
      token,
      state: AiSessionStateSchema.parse(
        toAiSessionStateResponse(token, session, options),
      ),
    };
  };

  const generateFrom = async (token: string) => {
    const generated = await generate.execute({ token, userId: USER_ID });
    const { execution } = generated.session;
    if (execution?.status !== 'generated') {
      throw new Error('Expected a generated session.');
    }
    return {
      token,
      recipe: toDurableGeneration(execution.result.recipe),
      response: AiGenerationSchema.parse(
        toAiGenerationResponse(token, generated.session, options),
      ),
    };
  };

  return {
    catalog,
    execute,
    recordCreation,
    interpret,
    generate: generateFrom,

    async start() {
      const { token } = await interpret();
      return generateFrom(token);
    },

    async choose(token: string, kind: AiIntent['kind']) {
      const { session } = await answer.execute({
        token,
        optionId: clarificationOptionId({ type: 'set_kind', kind }),
        userId: USER_ID,
      });
      return AiSessionStateSchema.parse(
        toAiSessionStateResponse(token, session, options),
      );
    },

    async answer(token: string, option: AiClarificationOption) {
      const { session } = await answer.execute({
        token,
        optionId: clarificationOptionId(option),
        userId: USER_ID,
      });
      return AiSessionStateSchema.parse(
        toAiSessionStateResponse(token, session, options),
      );
    },

    async refine(
      token: string,
      interpretation: RefinementInterpretation,
      selectedPositions: number[] = [],
    ) {
      planRefinement.mockResolvedValueOnce({
        promptVersion: 'refinement-v8',
        result: interpretation,
      });
      const { session } = await propose.execute({
        token,
        userId: USER_ID,
        refinement: 'change it',
        preservePositions: { add: selectedPositions, remove: [] },
      });
      return {
        pending: session.pendingRefinement,
        state: AiSessionStateSchema.parse(
          toAiSessionStateResponse(token, session, options),
        ),
      };
    },

    async apply(token: string, refinementId: string) {
      const { session } = await apply.execute({
        token,
        userId: USER_ID,
        refinementId,
      });
      const { execution } = session;
      if (execution?.status !== 'generated') {
        throw new Error('Expected a generated session.');
      }
      return {
        recipe: toDurableGeneration(execution.result.recipe),
        response: AiGenerationSchema.parse(
          toAiGenerationResponse(token, session, options),
        ),
      };
    },

    usedSeedNames(call = 0): string[] {
      return recordCreation.mock.calls[call][0].seeds.map((seed) => seed.name);
    },
  };
}

export type Journey = ReturnType<typeof createJourney>;

export async function applied(
  journey: Journey,
  token: string,
  interpretation: RefinementInterpretation,
  selectedPositions?: number[],
) {
  const { pending } = await journey.refine(
    token,
    interpretation,
    selectedPositions,
  );
  if (pending?.status !== 'proposed' || pending.candidate.status !== 'ready') {
    throw new Error(`Expected a ready candidate: ${JSON.stringify(pending)}`);
  }
  return {
    diff: pending.candidate.diff.intent,
    ...(await journey.apply(token, pending.id)),
  };
}

export const artistsOf = (tracks: readonly { artistName: string }[]) =>
  tracks.map((track) => track.artistName);
