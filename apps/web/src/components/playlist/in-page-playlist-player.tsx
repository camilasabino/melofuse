import {
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react'
import type { TrackDto } from '@melofuse/contracts'
import type { TrackRowAction } from '@/components/playlist/curated-tracks'
import {
  PLAYER_STEP_BAR_HEIGHT_PX,
  PlayerStepBar,
} from '@/components/playlist/player-step-bar'
import { PlayerTrackRow } from '@/components/playlist/player-track-row'
import { TrackListToggle } from '@/components/playlist/track-list-disclosure'
import { occurrenceKeys } from '@/components/playlist/track-curation'
import {
  useListeningPosition,
  type ListeningMemory,
} from '@/hooks/use-listening-position'
import { useSpotifyEmbedController } from '@/hooks/use-spotify-embed-controller'
import { useTrackListDisclosure } from '@/hooks/use-track-list-disclosure'
import { useT } from '@/i18n/use-t'
import { spotifyEmbedSrc, trackEmbedEntity } from '@/lib/spotify-iframe-api'
import { cn } from '@/lib/utils'

// overflow-clip, unlike overflow-hidden, keeps the sticky player working.
const playerShellClass =
  'overflow-clip rounded-panel border border-divider bg-charcoal-900 shadow-[0_20px_60px_-28px_rgb(0_0_0_/_0.85)]'

const embedAllow =
  'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture'

const FULL_EMBED_HEIGHT_PX = 152
const COMPACT_EMBED_HEIGHT_PX = 80
const NARROW_SCREEN_QUERY = '(max-width: 639px)'

type Notice = 'loading' | 'unavailable' | null

// Read once per player: a new height would recreate the embed and stop playback.
function embedHeightForScreen(): number {
  const isNarrow =
    typeof window.matchMedia === 'function' &&
    window.matchMedia(NARROW_SCREEN_QUERY).matches
  return isNarrow ? COMPACT_EMBED_HEIGHT_PX : FULL_EMBED_HEIGHT_PX
}

export function InPagePlaylistPlayer({
  tracks,
  spotifyId = null,
  active = true,
  rowAction,
  listening,
  showList = true,
}: Readonly<{
  tracks: TrackDto[]
  spotifyId?: string | null
  active?: boolean
  rowAction?: TrackRowAction
  listening?: ListeningMemory
  showList?: boolean
}>) {
  const t = useT()
  const list = tracks.filter((track) => track.id && track.name)
  const keys = occurrenceKeys(list)
  const ownListening = useListeningPosition()
  const { position, remember } = listening ?? ownListening
  const [loadedTrack, setLoadedTrack] = useState<TrackDto | null>(
    () => list.find((track) => track.id === position.trackId) ?? list[0] ?? null,
  )
  const [notice, setNotice] = useState<Notice>(null)
  const current = loadedTrack ?? list[0] ?? null
  const selectedIndex = current ? list.indexOf(current) : -1
  const previousList = useRef(list)
  const playlistEmbedId = spotifyId?.trim() || null
  const [seedTrackId] = useState<string | null>(current?.id ?? null)
  const listId = useId()
  const disclosure = useTrackListDisclosure(list, {
    expanded: position.expanded,
    onChange: (expanded) => remember({ expanded }),
  })

  const [embedHeight] = useState(embedHeightForScreen)

  const embed = useSpotifyEmbedController({
    enabled: active && Boolean(seedTrackId),
    seedTrackId,
    height: embedHeight,
    onEnded: advanceFrom,
  })

  function select(track: TrackDto) {
    setLoadedTrack(track)
    setNotice(null)
    remember({ trackId: track.id })
    disclosure.reveal(list.indexOf(track))
  }

  function advanceFrom(trackUri: string) {
    const index = list.findIndex(
      (track) => trackEmbedEntity(track.id) === trackUri,
    )
    const next = index < 0 ? undefined : list[index + 1]
    if (!next) {
      return
    }

    select(next)
    embed.load(next.id)
  }

  function start(track: TrackDto, command: (trackId: string) => boolean) {
    select(track)

    if (!active || embed.status === 'fallback') {
      return
    }
    if (embed.status !== 'ready') {
      embed.loadPaused(track.id)
      setNotice('loading')
      return
    }

    if (!command(track.id)) {
      setNotice('unavailable')
    }
  }

  function stepTo(index: number) {
    const neighbor = list[index]
    if (neighbor) {
      start(neighbor, embed.load)
    }
  }

  const revealCuedTrack = useEffectEvent(() => {
    disclosure.reveal(selectedIndex)
  })

  useLayoutEffect(() => {
    revealCuedTrack()
  }, [])

  const reconcileLoadedTrack = useEffectEvent(() => {
    const previous = previousList.current
    previousList.current = list
    if (!loadedTrack || list.includes(loadedTrack)) {
      return
    }

    const previousIndex = previous.indexOf(loadedTrack)
    if (previousIndex < 0) {
      return
    }
    if (list.length >= previous.length) {
      setLoadedTrack(list[previousIndex] ?? list[0] ?? null)
      return
    }

    const kept = new Set(list)
    const next = previous.slice(previousIndex + 1).find((track) => kept.has(track))
    const replacement =
      next ?? previous.slice(0, previousIndex).findLast((track) => kept.has(track))
    if (!replacement) {
      return
    }
    if (next && embed.isPlaying()) {
      select(next)
      embed.load(next.id)
      return
    }
    embed.loadPaused(replacement.id)
    select(replacement)
  })

  useLayoutEffect(() => {
    reconcileLoadedTrack()
  }, [tracks])

  if (!current) {
    if (!playlistEmbedId) {
      return null
    }

    return (
      <div className={playerShellClass}>
        <iframe
          title={t('preview.publishedPlayer')}
          src={spotifyEmbedSrc('playlist', playlistEmbedId)}
          width="100%"
          height={352}
          allow={embedAllow}
          loading="lazy"
          className="block border-0"
        />
      </div>
    )
  }

  const showFallback =
    embed.status === 'fallback' || embed.status === 'unavailable'

  let hint: string | null = null
  if (embed.phase === 'blocked') {
    hint = t('preview.embedPlayHint')
  } else if (notice === 'unavailable') {
    hint = t('preview.embedUnavailable')
  } else if (notice === 'loading' && embed.status === 'loading') {
    hint = t('preview.embedLoading')
  }

  let announcement = ''
  if (embed.phase === 'playing') {
    announcement = t('preview.announcePlaying', { track: current.name })
  } else if (embed.phase === 'paused') {
    announcement = t('preview.announcePaused', { track: current.name })
  }

  const deckStyle = {
    '--deck-offset': `calc(var(--app-header-height) + ${embedHeight + PLAYER_STEP_BAR_HEIGHT_PX}px)`,
  } as CSSProperties

  return (
    <div className={playerShellClass} style={deckStyle}>
      <div
        data-player-deck=""
        className={cn(
          'z-10 bg-charcoal-900 [@media(min-height:501px)]:sticky [@media(min-height:501px)]:top-(--app-header-height)',
          !showList && '[&>*:last-child]:border-b-0',
        )}
      >
        {/*
          Spotify owns the embed chrome (logo, overflow menu, Play on Spotify).
          Melofuse does not intercept those controls. Official iFrame API options
          only cover uri/url, width, height, and theme — not hiding native links.
        */}
        {/* A dark color scheme makes the browser paint white behind the iframe's rounded corners. */}
        <div className="relative bg-[#121212] [color-scheme:normal]">
          <div
            ref={embed.containerRef}
            className={cn('w-full', showFallback && 'hidden')}
            style={{ minHeight: embedHeight }}
            data-spotify-embed-host=""
          />
          {showFallback ? (
            <iframe
              key={current.id}
              title={current.name}
              src={spotifyEmbedSrc('track', current.id)}
              width="100%"
              height={embedHeight}
              allow={embedAllow}
              className="block border-0"
            />
          ) : null}
        </div>
        <PlayerStepBar
          number={selectedIndex + 1}
          total={list.length}
          hint={hint}
          announcement={announcement}
          onPrevious={() => stepTo(selectedIndex - 1)}
          onNext={() => stepTo(selectedIndex + 1)}
        />
      </div>
      {showList ? (
        <div className="[@media(min-height:501px)]:[&_:is(a,button)]:scroll-mt-(--deck-offset)">
          <ol id={listId}>
            {disclosure.visible.map((track, trackIndex) => (
              <PlayerTrackRow
                key={keys[trackIndex]}
                track={track}
                number={trackIndex + 1}
                phase={trackIndex === selectedIndex ? embed.phase : null}
                onPress={() => start(track, embed.press)}
                rowAction={rowAction}
              />
            ))}
          </ol>
          {disclosure.collapsible ? (
            <TrackListToggle
              expanded={disclosure.expanded}
              total={list.length}
              controls={listId}
              onToggle={disclosure.toggle}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
