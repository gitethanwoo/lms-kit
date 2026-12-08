'use client'

import { CaptionsIcon, MaximizeIcon, PauseIcon, PlayIcon } from 'lucide-react'
import Image from 'next/image'
import * as React from 'react'

import { Slider } from '@/components/ui/slider'
import { formatDuration } from '@/lms/format'
import type { ImageAsset } from '@/lms/types'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

/** The video's caption track, loaded but not drawn: the player shows the cues itself. */
function hiddenTrack(video: HTMLVideoElement) {
  const track = video.textTracks[0]
  if (track) track.mode = 'hidden'
  return track
}

/**
 * Lesson video. With `src` (an HLS manifest) it plays the real video: natively
 * in Safari, through hls.js elsewhere. Without one (a video still processing,
 * or a demo without the video pipeline) it runs a simulated clock over the
 * poster so the controls still work.
 *
 * Captions come from `captionsSrc` (WebVTT) when the video has them. Without
 * them, `transcript` stands in: the paragraph at the same point in the video.
 */
export function VideoPlayer({
  poster,
  durationSeconds,
  startAt = 0,
  src,
  captionsSrc,
  title,
  transcript,
  className,
  beforeLoad,
  onPositionChange,
  onPlayingChange,
  onEnded,
}: {
  poster?: ImageAsset
  durationSeconds: number
  startAt?: number
  src?: string
  captionsSrc?: string
  title: string
  transcript?: string[]
  className?: string
  /** Runs before the video's files load, e.g. to get the cookies that let the browser fetch them. */
  beforeLoad?: () => Promise<unknown>
  /** Called with the position in seconds as it plays or is moved. */
  onPositionChange?: (seconds: number) => void
  onPlayingChange?: (playing: boolean) => void
  onEnded?: () => void
}) {
  const videoRef = React.useRef<HTMLVideoElement>(null)
  const rootRef = React.useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = React.useState(false)
  const [position, setPosition] = React.useState(startAt)
  const [duration, setDuration] = React.useState(durationSeconds)
  const [showCaptions, setShowCaptions] = React.useState(false)
  const [cue, setCue] = React.useState('')
  const [failed, setFailed] = React.useState(false)
  const ended = position >= duration && duration > 0

  // Callbacks read through a ref so callers can pass inline functions.
  const callbacks = React.useRef({ onPositionChange, onPlayingChange, onEnded, beforeLoad })
  React.useEffect(() => {
    callbacks.current = { onPositionChange, onPlayingChange, onEnded, beforeLoad }
  })

  const positionRef = React.useRef(position)
  React.useEffect(() => {
    positionRef.current = position
    callbacks.current.onPositionChange?.(position)
  }, [position])

  React.useEffect(() => {
    callbacks.current.onPlayingChange?.(playing)
  }, [playing])

  // Load the stream: native HLS where the browser has it, hls.js elsewhere.
  React.useEffect(() => {
    const video = videoRef.current
    if (!src || !video) return
    let destroyed = false
    let hls: { destroy(): void } | undefined
    void (async () => {
      await callbacks.current.beforeLoad?.()
      if (destroyed) return
      if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = src
      } else {
        const { default: Hls } = await import('hls.js')
        if (destroyed) return
        if (!Hls.isSupported()) return setFailed(true)
        const instance = new Hls({ startPosition: positionRef.current })
        instance.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal) setFailed(true)
        })
        instance.loadSource(src)
        instance.attachMedia(video)
        hls = instance
      }
      video.currentTime = positionRef.current
    })()
    return () => {
      destroyed = true
      hls?.destroy()
    }
  }, [src])

  // Captions from the WebVTT track, drawn by the player rather than the browser.
  React.useEffect(() => {
    const track = videoRef.current && hiddenTrack(videoRef.current)
    if (!track) return
    const onCue = () => {
      const active = track.activeCues?.[0] as VTTCue | undefined
      setCue(active?.text ?? '')
    }
    track.addEventListener('cuechange', onCue)
    return () => track.removeEventListener('cuechange', onCue)
  }, [captionsSrc])

  // The simulated clock, which ends when it reaches the duration.
  React.useEffect(() => {
    if (!playing || src) return
    const timer = window.setInterval(() => {
      const next = Math.min(positionRef.current + 1, durationSeconds)
      setPosition(next)
      if (next >= durationSeconds) {
        setPlaying(false)
        callbacks.current.onEnded?.()
      }
    }, 1000)
    return () => window.clearInterval(timer)
  }, [playing, src, durationSeconds])

  function toggle() {
    const video = videoRef.current
    if (src && video) {
      if (video.paused) void video.play().catch(() => setPlaying(false))
      else video.pause()
      return
    }
    if (ended) setPosition(0)
    setPlaying((value) => !value)
  }

  function seek(seconds: number) {
    setPosition(seconds)
    if (videoRef.current) videoRef.current.currentTime = seconds
  }

  const fallbackCaption =
    !captionsSrc && transcript && transcript.length > 0
      ? transcript[
          Math.min(
            transcript.length - 1,
            Math.floor((position / Math.max(duration, 1)) * transcript.length),
          )
        ]
      : undefined
  const caption = captionsSrc ? cue : fallbackCaption
  const hasCaptions = Boolean(captionsSrc || transcript?.length)
  // Files under /video/ need the viewer's cookies, which the image optimizer doesn't have.
  const posterIsPrivate = poster?.src.startsWith('/video/')

  return (
    <div
      ref={rootRef}
      className={cn(
        'group relative aspect-video overflow-hidden rounded-lg bg-black text-white',
        className,
      )}
    >
      {src ? (
        // The caption track is added below when the video has one; without it the
        // player draws the transcript as captions instead.
        // oxlint-disable-next-line jsx-a11y/media-has-caption
        <video
          ref={videoRef}
          poster={poster?.src}
          className="size-full object-contain"
          onTimeUpdate={(event) => setPosition(event.currentTarget.currentTime)}
          onLoadedMetadata={(event) => {
            if (Number.isFinite(event.currentTarget.duration))
              setDuration(event.currentTarget.duration)
          }}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setPlaying(false)
            callbacks.current.onEnded?.()
          }}
          playsInline
          crossOrigin="anonymous"
        >
          {captionsSrc && <track kind="captions" src={captionsSrc} srcLang="en" label="English" />}
        </video>
      ) : poster ? (
        <Image
          src={poster.src}
          alt={poster.alt}
          fill
          sizes="(min-width: 1024px) 70vw, 100vw"
          className="object-cover"
          priority
          unoptimized={posterIsPrivate}
        />
      ) : null}

      {failed && (
        <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm">
          This video can’t play right now. Reload the page to try again.
        </p>
      )}

      {showCaptions && caption && (
        <p className="absolute inset-x-0 bottom-16 mx-auto w-fit max-w-[80%] rounded bg-black/70 px-2 py-1 text-center text-sm">
          {caption}
        </p>
      )}

      <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-black/70 to-transparent px-2 pt-8 pb-2 sm:gap-3 sm:px-4 sm:pb-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={toggle}
          aria-label={playing ? `Pause ${title}` : `Play ${title}`}
          className="rounded-md text-white hover:bg-white/15 hover:text-white focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-white dark:hover:bg-white/15"
        >
          {playing ? (
            <PauseIcon className="size-5 fill-current" />
          ) : (
            <PlayIcon className="size-5 fill-current" />
          )}
        </Button>
        <span className="shrink-0 text-xs tabular-nums sm:text-sm">
          {formatDuration(position)} / {formatDuration(duration)}
        </span>
        <Slider
          aria-label="Seek"
          min={0}
          max={Math.max(duration, 1)}
          value={[position]}
          onValueChange={(value) => seek(Array.isArray(value) ? value[0] : value)}
          format={(value: number) => formatDuration(value)}
          className="min-w-0 flex-1 [&_[data-slot=slider-track]]:bg-white/30"
        />
        {hasCaptions && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowCaptions((value) => !value)}
            aria-pressed={showCaptions}
            aria-label="Captions"
            className="rounded-md text-white hover:bg-white/15 hover:text-white focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-white dark:hover:bg-white/15 aria-pressed:bg-white/20"
          >
            <CaptionsIcon className="size-5" />
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => void rootRef.current?.requestFullscreen?.()}
          aria-label="Full screen"
          className="rounded-md text-white hover:bg-white/15 hover:text-white focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-white dark:hover:bg-white/15 hidden sm:inline-flex"
        >
          <MaximizeIcon className="size-5" />
        </Button>
      </div>
    </div>
  )
}
