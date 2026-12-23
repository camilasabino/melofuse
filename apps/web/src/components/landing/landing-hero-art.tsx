import { Cassette } from '@/components/brand/cassette'
import { EDITORIAL_MIX, SEED_INKS } from '@/components/brand/editorial-music'
import { Handwritten } from '@/components/brand/handwritten'
import { useT } from '@/i18n/use-t'

export function LandingHeroArt() {
  const t = useT()
  const { seeds, tracks } = EDITORIAL_MIX

  return (
    <figure className="m-0 w-full max-w-136 space-y-4">
      <div aria-hidden className="grid">
        <Cassette label="mix" rightReelShare={0.5} turning className="z-10 w-full">
          <Handwritten className="block text-[length:7.4cqi] leading-[1.05]">
            {seeds.join(' + ')}
          </Handwritten>
        </Cassette>
        <ol className="paper-face m-0 -mt-6 grid list-none grid-cols-1 gap-x-6 justify-self-center rounded-card px-5 pb-4 pt-10 w-[92%] sm:grid-cols-2">
          {tracks.map((track, index) => (
            <li
              key={track.title}
              className="flex min-w-0 items-baseline gap-2.5 border-b border-print/25 py-1.5"
            >
              <span
                className="type-digits min-w-6 rounded-art px-1 text-center text-support text-print"
                style={{ backgroundColor: SEED_INKS[track.seed] }}
              >
                {index + 1}
              </span>
              <span className="font-hand text-[1.375rem] leading-tight text-print">
                {track.title}
              </span>
            </li>
          ))}
        </ol>
      </div>
      <figcaption className="text-caption text-ink-muted">
        {t('landing.exampleNote')}
      </figcaption>
    </figure>
  )
}
