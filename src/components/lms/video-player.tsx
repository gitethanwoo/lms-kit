'use client'

import { CaptionsIcon, MaximizeIcon, PauseIcon, PlayIcon } from 'lucide-react'
import Image from 'next/image'
import * as React from 'react'

import { Slider } from '@/components/ui/slider'
import { formatDuration } from '@/lms/format'
import type { ImageAsset } from '@/lms/types'
import { cn } from '@/lib/utils'

/**
 * Lesson video. With `src` it drives a real <video>; without one (the demo
 * has no encoded video yet) it plays a simulated clock over the poster so the
 * controls can be reviewed. HLS from MediaConvert plugs in through `src`.
 *
 * Until captions arrive as timed text, `captions` is the lesson's transcript
 * and the caption shown is the paragraph at the same point in the video.
 */
export function VideoPlayer({
  poster,
  durationSeconds,
  startAt = 0,
  src,
  title,
  captions,
  className,
  onPositionChange,
  onPlayingChange,
  onEnded,
}: {
  poster: ImageAsset
  durationSeconds: number
  startAt?: number
  src?: string
  title: string
  captions?: string[]
  className?: string
  /** Called with the position in seconds as it plays or is moved. */
  onPositionChange?: (seconds: number) => void
  onPlayingChange?: (playing: boolean) => void
  onEnded?: () => void
}) {
  const videoRef = React.useRef<HTMLVideoElement>(null)
  const rootRef = React.useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = React.useState(false)
  const [position, setPosition] = React.useState(startAt)
  const [showCaptions, setShowCaptions] = React.useState(false)
  const ended = position >= durationSeconds

  // Callbacks read through a ref so callers can pass inline functions.
  const callbacks = React.useRef({ onPositionChange, onPlayingChange, onEnded })
  React.useEffect(() => {
    callbacks.current = { onPositionChange, onPlayingChange, onEnded }
  })

  const positionRef = React.useRef(position)
  React.useEffect(() => {
    positionRef.current = position
    callbacks.current.onPositionChange?.(position)
  }, [position])

  React.useEffect(() => {
    callbacks.current.onPlayingChange?.(playing)
  }, [playing])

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
    if (video) {
      if (video.paused) void video.play()
      else video.pause()
    } else if (ended) {
      setPosition(0)
    }
    setPlaying((value) => !value)
  }

  function seek(seconds: number) {
    setPosition(seconds)
    if (videoRef.current) videoRef.current.currentTime = seconds
  }

  const caption =
    captions && captions.length > 0
      ? captions[Math.min(captions.length - 1, Math.floor((position / Math.max(durationSeconds, 1)) * captions.length))]
      : undefined

  return (
    <div
      ref={rootRef}
      className={cn('group relative aspect-video overflow-hidden rounded-lg bg-black text-white', className)}
    >
      {src ? (
        <video
          ref={videoRef}
          src={src}
          poster={poster.src}
          className="size-full object-cover"
          onTimeUpdate={(event) => setPosition(event.currentTarget.currentTime)}
          onEnded={() => {
            setPlaying(false)
            callbacks.current.onEnded?.()
          }}
          playsInline
        />
      ) : (
        <Image src={poster.src} alt={poster.alt} fill sizes="(min-width: 1024px) 70vw, 100vw" className="object-cover" priority />
      )}

      {showCaptions && caption && (
        <p className="absolute inset-x-0 bottom-16 mx-auto w-fit max-w-[80%] rounded bg-black/70 px-2 py-1 text-center text-sm">
          {caption}
        </p>
      )}

      <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-black/70 to-transparent px-2 pt-8 pb-2 sm:gap-3 sm:px-4 sm:pb-3">
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? `Pause ${title}` : `Play ${title}`}
          className="flex size-8 items-center justify-center rounded-md hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
        >
          {playing ? <PauseIcon className="size-5 fill-current" /> : <PlayIcon className="size-5 fill-current" />}
        </button>
        <span className="shrink-0 text-xs tabular-nums sm:text-sm">
          {formatDuration(position)} / {formatDuration(durationSeconds)}
        </span>
        <Slider
          aria-label="Seek"
          min={0}
          max={durationSeconds}
          value={[position]}
          onValueChange={(value) => seek(Array.isArray(value) ? value[0] : value)}
          format={(value: number) => formatDuration(value)}
          className="min-w-0 flex-1 [&_[data-slot=slider-track]]:bg-white/30"
        />
        {captions && captions.length > 0 && (
          <button
            type="button"
            onClick={() => setShowCaptions((value) => !value)}
            aria-pressed={showCaptions}
            aria-label="Captions"
            className="flex size-8 items-center justify-center rounded-md hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none aria-pressed:bg-white/20"
          >
            <CaptionsIcon className="size-5" />
          </button>
        )}
        <button
          type="button"
          onClick={() => void rootRef.current?.requestFullscreen?.()}
          aria-label="Full screen"
          className="hidden size-8 sm:flex items-center justify-center rounded-md hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
        >
          <MaximizeIcon className="size-5" />
        </button>
      </div>
    </div>
  )
}
