import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import type { TrackDto } from '@melofuse/contracts'
import type { TrackRowAction } from '@/components/playlist/curated-tracks'
import {
  PLAYER_STEP_BAR_HEIGHT_PX,
  PlayerStepBar,
} from '@/components/playlist/player-step-bar'
import { PlayerEmbedCover } from '@/components/playlist/player-embed-cover'
import { PlayerTrackRow } from '@/components/playlist/player-track-row'
import { PLAIN_INK, type SongInk } from '@/components/playlist/song-ink'
import { TrackSheet } from '@/components/playlist/track-sheet'
import {
  useListeningPosition,
  type ListeningMemory,
} from '@/hooks/use-listening-position'
import { useDocked } from '@/hooks/use-docked'
import { useMeasuredHeight } from '@/hooks/use-measured-height'
import { usePinned } from '@/hooks/use-pinned'
import { useSpotifyEmbedController } from '@/hooks/use-spotify-embed-controller'
import { useTrackSheet } from '@/hooks/use-track-sheet'
import { useT } from '@/i18n/use-t'
import {
  forgetResumedTrack,
  readResumedTrackId,
  reloadPageKeepingTrack,
} from '@/lib/player-reload'
import { playlistEmbedSrc, trackEmbedEntity } from '@/lib/spotify-iframe-api'
import { cn, focusRing } from '@/lib/utils'

const embedAllow =
  'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture'

const FULL_EMBED_HEIGHT_PX = 152
const COMPACT_EMBED_HEIGHT_PX = 80
const NARROW_SCREEN_QUERY = '(max-width: 639px)'

// Read once per player: a new height would recreate the embed and stop playback.
function embedHeightForScreen(): number {
  const isNarrow =
    typeof window.matchMedia === 'function' &&
    window.matchMedia(NARROW_SCREEN_QUERY).matches
  return isNarrow ? COMPACT_EMBED_HEIGHT_PX : FULL_EMBED_HEIGHT_PX
}

export function InPagePlaylistPlayer({
  tracks,
  sideB = null,
  toolbar,
  songInk = PLAIN_INK,
  spotifyId = null,
  active = true,
  rowAction,
  listening,
  showList = true,
}: Readonly<{
  tracks: TrackDto[]
  sideB?: TrackDto | null
  toolbar?: ReactNode
  songInk?: SongInk
  spotifyId?: string | null
  active?: boolean
  rowAction?: TrackRowAction
  listening?: ListeningMemory
  showList?: boolean
}>) {
  const t = useT()
  const list = tracks.filter((track) => track.id && track.name)
  const ownListening = useListeningPosition()
  const memory = listening ?? ownListening
  const { position, remember } = memory
  const [loadedTrack, setLoadedTrack] = useState<TrackDto | null>(() => {
    const trackId = readResumedTrackId() ?? position.trackId
    return list.find((track) => track.id === trackId) ?? list[0] ?? null
  })
  const current = loadedTrack ?? list[0] ?? null
  const selectedIndex = current ? list.indexOf(current) : -1
  const previousList = useRef(list)
  const playlistEmbedId = spotifyId?.trim() || null
  const [seedTrackId] = useState<string | null>(current?.id ?? null)
  const sheet = useTrackSheet(list, sideB, memory)
  const playerRef = useRef<HTMLDivElement>(null)
  const deckEndRef = useRef<HTMLDivElement>(null)
  const isPinned = usePinned(playerRef)
  const [embedHeight] = useState(embedHeightForScreen)
  const [isDocked, setIsDocked] = useState(false)
  const playerHeight = useMeasuredHeight(
    playerRef,
    embedHeight + PLAYER_STEP_BAR_HEIGHT_PX,
    isDocked,
  )
  useDocked(playerRef, deckEndRef, playerHeight, setIsDocked)

  const embed = useSpotifyEmbedController({
    enabled: active && Boolean(seedTrackId),
    seedTrackId,
    height: embedHeight,
    onEnded: advanceFrom,
  })

  function select(track: TrackDto) {
    setLoadedTrack(track)
    remember({ trackId: track.id })
    const index = list.indexOf(track)
    sheet.reveal(index)
    sheet.follow(selectedIndex, index)
  }

  function advanceFrom(trackUri: string) {
    const index = list.findIndex(
      (track) => trackEmbedEntity(track.id) === trackUri,
    )
    const next = index < 0 ? undefined : list[index + 1]
    if (!next) {
      return
    }

    // The frame is about to be covered and made inert, which would drop a focus held inside it.
    if (embed.containerRef.current?.contains(document.activeElement)) {
      playerRef.current?.focus({ preventScroll: true })
    }
    select(next)
    embed.load(next.id)
  }

  function start(track: TrackDto, command: (trackId: string) => void) {
    select(track)
    command(track.id)
  }

  function stepTo(index: number) {
    const neighbor = list[index]
    if (neighbor) {
      start(neighbor, embed.load)
    }
  }

  const revealCuedTrack = useEffectEvent(() => {
    sheet.reveal(selectedIndex)
  })

  useLayoutEffect(() => {
    revealCuedTrack()
    forgetResumedTrack()
  }, [])

  const isPlaying = embed.phase === 'playing'
  const rememberPlaying = useEffectEvent((playing: boolean) => {
    remember({ playing })
  })

  useEffect(() => {
    if (!isPlaying) {
      return
    }
    rememberPlaying(true)
    return () => rememberPlaying(false)
  }, [isPlaying])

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
      <div className="fuselist-player">
        <iframe
          title={t('preview.publishedPlayer')}
          src={playlistEmbedSrc(playlistEmbedId)}
          width="100%"
          height={352}
          allow={embedAllow}
          loading="lazy"
          className="block border-0"
        />
      </div>
    )
  }

  const coverState = embed.status === 'ready' ? null : embed.status

  let hint: string | null = null
  if (embed.phase === 'blocked') {
    hint = t('preview.embedPlayHint')
  } else if (embed.isBuffering) {
    hint = t('preview.embedBuffering')
  }

  let announcement = ''
  if (coverState === 'failed' || coverState === 'needs-reload') {
    announcement = t('preview.embedFailed')
  } else if (coverState === 'stalled') {
    announcement = t('preview.embedSlow')
  } else if (embed.phase === 'playing') {
    announcement = t('preview.announcePlaying', { track: current.name })
  } else if (embed.phase === 'paused') {
    announcement = t('preview.announcePaused', { track: current.name })
  }

  function retry() {
    playerRef.current?.focus({ preventScroll: true })
    embed.retry()
  }

  const deckStyle = {
    '--player-height': `${playerHeight}px`,
  } as CSSProperties

  return (
    <>
      <div aria-hidden className="fuselist-well pit" style={deckStyle} />
      <div
        aria-hidden
        data-pinned={isPinned || undefined}
        data-docked={isDocked || undefined}
        className="fuselist-shelf"
        style={deckStyle}
      />
      <div ref={deckEndRef} aria-hidden className="fuselist-deck-end" />
      <div
        ref={playerRef}
        role="group"
        aria-label={t('preview.embedPlayer')}
        tabIndex={-1}
        data-player-deck=""
        data-docked={isDocked || undefined}
        className={cn('fuselist-player group/deck', focusRing)}
      >
        {/*
          Spotify owns the embed chrome (logo, overflow menu, Play on Spotify).
          Melofuse does not intercept those controls. Official iFrame API options
          only cover uri/url, width, height, and theme — not hiding native links.
        */}
        {/* A dark color scheme makes the browser paint white behind the iframe's rounded corners. */}
        <div className="relative bg-pit [color-scheme:normal]">
          <div
            ref={embed.containerRef}
            className="w-full"
            style={{ minHeight: embedHeight }}
            inert={coverState !== null}
            data-spotify-embed-host=""
          />
          {coverState ? (
            <PlayerEmbedCover
              track={current}
              state={coverState}
              onRetry={retry}
              onReload={() => reloadPageKeepingTrack(current.id)}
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
        <div className="fuselist-songs" data-under-player="" style={deckStyle}>
          <TrackSheet
            sheet={sheet}
            header={toolbar}
            renderRow={({ key, track, number, className }) => (
              <PlayerTrackRow
                key={key}
                track={track}
                number={number}
                phase={number - 1 === selectedIndex ? embed.phase : null}
                onPress={() => start(track, embed.press)}
                rowAction={rowAction}
                style={songInk(track)}
                className={className}
              />
            )}
          />
        </div>
      ) : null}
    </>
  )
}
