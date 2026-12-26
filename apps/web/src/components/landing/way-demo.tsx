import type { CSSProperties, ReactNode } from 'react'
import { MAX_TRACKS, MIN_DISCOVER_TRACKS } from '@melofuse/contracts'
import { Notepad } from '@/components/ai/notepad'
import { Cassette } from '@/components/brand/cassette'
import { Handwritten } from '@/components/brand/handwritten'
import {
  AI_EXAMPLE,
  DISCOVER_EXAMPLE,
  MIX_EXAMPLE,
} from '@/components/landing/landing-examples'
import { FactRows } from '@/components/playlist/recipe-summary'
import { seedInk } from '@/components/playlist/song-ink'
import { FaderPreview } from '@/components/ui/fader'
import { useT } from '@/i18n/use-t'
import type { CreationMethodId } from '@/lib/creation-methods'
import { formatSongCount } from '@/lib/song-count'

const MARKED_PARTS = /\[(.+?)\]/
const NO_BREAK_SPACE = '\u00a0'

function joinNames(names: readonly string[], separator: string): string {
  return names.map((name) => name.replaceAll(' ', NO_BREAK_SPACE)).join(separator)
}

type DemoSong = Readonly<{ title: string; seed: number; artist?: string }>

function SongSheet({
  songs,
  children,
}: Readonly<{ songs: readonly DemoSong[]; children?: ReactNode }>) {
  return (
    <div className="demo-sheet">
      {children}
      <ol className="demo-songs">
        {songs.map(({ title, seed, artist }, index) => (
          <li
            key={title}
            style={{ '--ink': seedInk(seed), '--step': index } as CSSProperties}
          >
            <span className="demo-number type-digits">{index + 1}</span>
            <span className="min-w-0">
              <Handwritten className="block">{title}</Handwritten>
              {artist ? (
                <span className="block text-support text-ink-secondary">{artist}</span>
              ) : null}
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}

function MixDemo() {
  const { artists, songs } = MIX_EXAMPLE

  return (
    <>
      <div className="demo-object">
        <Cassette label="mix" rightReelShare={0.62}>
          <Handwritten className="block text-[length:7.4cqi] leading-none">
            {joinNames(artists, ' + ')}
          </Handwritten>
        </Cassette>
      </div>
      <SongSheet songs={songs}>
        <ul className="demo-artists">
          {artists.map((artist, index) => (
            <li key={artist} style={{ '--ink': seedInk(index) } as CSSProperties}>
              <Handwritten>{artist}</Handwritten>
            </li>
          ))}
        </ul>
      </SongSheet>
    </>
  )
}

function DiscoverDemo() {
  const t = useT()
  const { picks, relatedArtists, songCount, songs } = DISCOVER_EXAMPLE

  return (
    <>
      <div className="demo-object space-y-3">
        <div className="size-board demo-board">
          <p className="text-support font-medium">{t('landing.discover.related')}</p>
          <ul className="demo-related">
            {relatedArtists.map((artist) => (
              <li key={artist}>
                <Handwritten>{artist}</Handwritten>
              </li>
            ))}
          </ul>
          <FaderPreview
            label={t('discover.stepDetails')}
            min={MIN_DISCOVER_TRACKS}
            max={MAX_TRACKS}
            value={songCount}
            valueText={formatSongCount(songCount, t)}
          />
        </div>
        <p className="text-support text-ink-secondary">{t('landing.discover.picks')}</p>
        <ul className="demo-picks">
          {picks.map(({ title, artist }) => (
            <li key={title}>
              <Handwritten className="block text-[1.5625rem] leading-none">{title}</Handwritten>
              <span className="block text-support font-medium">{artist}</span>
            </li>
          ))}
        </ul>
      </div>
      <SongSheet songs={songs} />
    </>
  )
}

function AiDemo() {
  const t = useT()
  const { artists, songCount, songs } = AI_EXAMPLE

  return (
    <>
      <div className="demo-object">
        <Notepad size="small">
          <p className="notepad-text">
            {t('landing.ai.prompt')
              .split(MARKED_PARTS)
              .map((part, index) =>
                index % 2 === 1 ? (
                  <mark
                    key={part}
                    className="demo-understood"
                    style={{ '--step': (index - 1) / 2 } as CSSProperties}
                  >
                    {part}
                  </mark>
                ) : (
                  part
                ),
              )}
          </p>
        </Notepad>
      </div>
      <SongSheet songs={songs}>
        <h4 className="demo-heard">
          <Handwritten>{t('ai.summary.title')}</Handwritten>
        </h4>
        <FactRows
          items={[
            { label: t('ai.summary.basedOn'), value: joinNames(artists, ' · ') },
            { label: t('ai.summary.songs'), value: String(songCount) },
            { label: t('create.reach'), value: t('create.mix.rarities') },
            { label: t('ai.summary.versions'), value: t('create.noLiveVersions') },
          ]}
        />
      </SongSheet>
    </>
  )
}

const DEMOS: Readonly<Record<CreationMethodId, () => ReactNode>> = {
  mix: MixDemo,
  discover: DiscoverDemo,
  ai: AiDemo,
}

export function WayDemo({ way }: Readonly<{ way: CreationMethodId }>) {
  const Demo = DEMOS[way]

  return (
    <div className="demo-case" data-demo={way}>
      <Demo />
    </div>
  )
}
