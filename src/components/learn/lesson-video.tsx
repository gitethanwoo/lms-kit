'use client'

import { useRouter } from 'next/navigation'
import * as React from 'react'

import { prepareVideoAction } from '@/components/lms/video-actions'
import { VideoPlayer } from '@/components/lms/video-player'
import type { ImageAsset } from '@/lms/types'

import { completeLessonAction, saveVideoPositionAction } from './actions'

const saveEvery = 15_000

/**
 * The lesson's video, remembering where the learner is: on pause, every 15
 * seconds while it plays, and when they leave the page. A lesson that
 * completes after its video is marked complete when the video ends.
 */
export function LessonVideo({
  courseSlug,
  lessonSlug,
  videoId,
  trackPosition,
  completeOnEnd,
  ...player
}: {
  courseSlug: string
  lessonSlug: string
  videoId: string
  /** False once the lesson is complete: there's no place to keep. */
  trackPosition: boolean
  completeOnEnd: boolean
  poster?: ImageAsset
  durationSeconds: number
  startAt: number
  title: string
  src?: string
  captionsSrc?: string
  transcript?: string[]
}) {
  const router = useRouter()
  const position = React.useRef(player.startAt)
  const saved = React.useRef({ seconds: player.startAt, at: 0 })

  const save = React.useCallback(() => {
    if (!trackPosition) return
    const seconds = position.current
    saved.current.at = Date.now()
    if (Math.abs(seconds - saved.current.seconds) < 1) return
    saved.current.seconds = seconds
    void saveVideoPositionAction(courseSlug, lessonSlug, seconds).catch(() => {})
  }, [courseSlug, lessonSlug, trackPosition])

  React.useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') save()
    }
    window.addEventListener('pagehide', save)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      window.removeEventListener('pagehide', save)
      document.removeEventListener('visibilitychange', onHide)
      save()
    }
  }, [save])

  return (
    <VideoPlayer
      {...player}
      beforeLoad={() => prepareVideoAction(videoId)}
      onPositionChange={(seconds) => {
        position.current = seconds
        if (Date.now() - saved.current.at >= saveEvery) save()
      }}
      onPlayingChange={(playing) => {
        if (playing) saved.current.at = Date.now()
        else save()
      }}
      onEnded={() => {
        if (!completeOnEnd || !trackPosition) return
        void completeLessonAction(courseSlug, lessonSlug, { stay: true }).then(() =>
          router.refresh(),
        )
      }}
    />
  )
}
