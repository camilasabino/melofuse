import { Inject, Injectable } from '@nestjs/common';
import {
  refinementApplyBlocker,
  withAppliedRefinement,
  type AiSession,
} from '@/domain/ai/ai-session';
import {
  AI_SESSION_REPOSITORY,
  type AiSessionRepositoryPort,
} from '@/domain/repositories/ai-session.repository.port';
import {
  settlePendingRefinement,
  type SettleAiRefinementCommand,
} from '@/application/services/ai-refinement-settlement';
import {
  logAiDiagnostic,
  traceAiOperation,
} from '@/application/services/ai-observability';
import { CreationUsageRecorder } from '@/application/services/creation-usage-recorder.service';
import type { AiSessionCommandResult } from './create-ai-session.use-case';

@Injectable()
export class ApplyAiRefinementUseCase {
  constructor(
    @Inject(AI_SESSION_REPOSITORY)
    private readonly sessions: AiSessionRepositoryPort,
    private readonly usage: CreationUsageRecorder,
  ) {}

  execute(command: SettleAiRefinementCommand): Promise<AiSessionCommandResult> {
    return traceAiOperation('refinement_apply', async (trace) => {
      const { previous, settled } = await settlePendingRefinement(
        this.sessions,
        command,
        {
          blockerOf: refinementApplyBlocker,
          settle: withAppliedRefinement,
        },
      );
      await this.recordCreation(command.userId, previous);

      trace.record('applied', {
        ...(settled.execution?.status === 'generated'
          ? { trackCount: settled.execution.result.playlist.tracks.length }
          : {}),
        refinementAttempt: settled.refinementAttempts,
      });
      return { token: command.token, session: settled };
    });
  }

  private async recordCreation(
    userId: string | null,
    applied: AiSession,
  ): Promise<void> {
    const pending = applied.pendingRefinement;
    if (
      userId === null ||
      pending?.status !== 'proposed' ||
      pending.candidate.status !== 'ready' ||
      !pending.candidate.countsAsCreation
    ) {
      return;
    }
    const { result } = pending.candidate;
    await this.usage.record(
      userId,
      { generation: result.recipe, seeds: result.playlist.seeds },
      (error) =>
        logAiDiagnostic('refinement_apply', 'usage_not_recorded', error),
    );
  }
}
