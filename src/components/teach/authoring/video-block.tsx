'use client'

import { CirclePlayIcon, LoaderCircleIcon, PlayIcon, TriangleAlertIcon } from 'lucide-react'
import Image from 'next/image'
import * as React from 'react'

import { prepareVideoAction } from '@/components/lms/video-actions'
import { VideoPlayer } from '@/components/lms/video-player'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { formatDuration } from '@/lms/format'
import type { VideoAsset } from '@/lms/types'

import { finishVideoUploadAction, startVideoUploadAction, videoStatusAction } from './actions'

const accept = 'video/mp4,video/quicktime,video/webm,video/x-m4v,video/x-matroska'

/** Sends the file to the signed upload URL, reporting progress from 0 to 1. */
function put(url: string, file: File, contentType: string, onProgress: (done: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest()
    request.open('PUT', url)
    request.setRequestHeader('Content-Type', contentType)
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total)
    }
    request.onload = () =>
      request.status < 300 ? resolve() : reject(new Error(`Upload failed (${request.status})`))
    request.onerror = () => reject(new Error('Upload failed'))
    request.send(file)
  })
}

/**
 * A new video block: choose a file and it uploads straight away, so the
 * encoding can start while the rest of the lesson is written.
 */
export function VideoUpload({
  courseSlug,
  onUploaded,
}: {
  courseSlug: string
  onUploaded: (video: VideoAsset) => void
}) {
  const input = React.useRef<HTMLInputElement>(null)
  const [file, setFile] = React.useState<File>()
  const [progress, setProgress] = React.useState<number>()
  const [error, setError] = React.useState<string>()

  async function upload(chosen: File) {
    setFile(chosen)
    setError(undefined)
    setProgress(0)
    try {
      const started = await startVideoUploadAction(courseSlug, {
        name: chosen.name,
        type: chosen.type,
        size: chosen.size,
      })
      if (started.error !== undefined) throw new Error(started.error)
      await put(started.uploadUrl, chosen, started.contentType, setProgress)
      const finished = await finishVideoUploadAction(courseSlug, started.videoId)
      if (finished.error !== undefined) throw new Error(finished.error)
      onUploaded(finished.video)
    } catch (caught) {
      setProgress(undefined)
      setError(caught instanceof Error ? caught.message : 'The upload didn’t finish. Try again.')
    }
  }

  const uploading = progress !== undefined
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-dashed px-4 py-4">
      <div className="flex flex-wrap items-center gap-3">
        <CirclePlayIcon aria-hidden className="size-4 text-muted-foreground" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-medium">{file ? file.name : 'Add a video'}</span>
          <span className="text-sm text-muted-foreground">
            {uploading
              ? `Uploading… ${Math.round((progress ?? 0) * 100)}%`
              : 'MP4, MOV, WebM or MKV, up to 5 GB. Captions are made for you.'}
          </span>
        </span>
        <Input
          ref={input}
          type="file"
          accept={accept}
          className="sr-only w-px"
          aria-label="Choose a video"
          onChange={(event) => {
            const chosen = event.target.files?.[0]
            event.target.value = ''
            if (chosen) void upload(chosen)
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={uploading}
          onClick={() => input.current?.click()}
        >
          {file && !uploading ? 'Choose another video' : 'Choose a video'}
        </Button>
      </div>
      {uploading && (
        <Progress value={Math.round((progress ?? 0) * 100)} aria-label="Upload progress" />
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

/** Nothing left to wait for: it failed, or it's ready and its captions are settled too. */
const settled = (video: VideoAsset) =>
  video.status === 'failed' ||
  (video.status === 'ready' &&
    video.captionsStatus !== 'pending' &&
    video.captionsStatus !== 'running')

/**
 * A video block in the composer. While the video encodes it shows progress and
 * checks back every few seconds; once ready it plays, so the author can watch
 * what learners will see.
 */
export function ComposerVideo({
  video,
  onChange,
}: {
  video: VideoAsset
  onChange: (video: VideoAsset) => void
}) {
  const onChangeRef = React.useRef(onChange)
  React.useEffect(() => {
    onChangeRef.current = onChange
  })

  const done = settled(video)
  React.useEffect(() => {
    if (done) return
    const timer = window.setInterval(async () => {
      const next = await videoStatusAction(video.id).catch(() => undefined)
      if (next) onChangeRef.current(next)
    }, 3000)
    return () => window.clearInterval(timer)
  }, [video.id, done])

  if (video.status === 'failed') {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-destructive/40 px-4 py-4">
        <TriangleAlertIcon aria-hidden className="mt-0.5 size-4 text-destructive" />
        <span className="flex flex-col gap-1">
          <span className="text-sm font-medium">{video.title} couldn’t be processed</span>
          <span className="text-sm text-muted-foreground">
            {video.error ? `${video.error} ` : ''}Remove this block and upload the video again.
          </span>
        </span>
      </div>
    )
  }

  if (video.status !== 'ready') {
    return (
      <div className="flex aspect-[21/9] flex-col items-center justify-center gap-2 rounded-lg bg-muted px-6 text-center">
        <LoaderCircleIcon aria-hidden className="size-5 animate-spin text-muted-foreground" />
        <span className="text-sm font-medium">Processing {video.title}</span>
        <span className="max-w-sm text-sm text-muted-foreground">
          Encoding for every screen size. You can keep writing; save the draft whenever you like.
        </span>
      </div>
    )
  }

  const captions = {
    pending: 'Making captions…',
    running: 'Making captions…',
    complete: 'Captions ready.',
    failed: 'Captions couldn’t be made for this video.',
    skipped: 'No captions: automatic captions are off here.',
  }[video.captionsStatus]

  return (
    <div className="flex flex-col gap-2">
      {video.src ? (
        <VideoPlayer
          src={video.src}
          captionsSrc={video.captions}
          transcript={video.transcript}
          poster={video.poster}
          durationSeconds={video.durationSeconds}
          title={video.title}
          beforeLoad={() => prepareVideoAction(video.id)}
        />
      ) : (
        <div className="relative aspect-[21/9] overflow-hidden rounded-lg bg-muted">
          {video.poster && (
            <Image
              src={video.poster.src}
              alt={video.poster.alt}
              fill
              sizes="48rem"
              className="object-cover"
            />
          )}
          <span className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-md bg-background/90 px-2 py-1 text-sm font-medium tabular-nums">
            <PlayIcon aria-hidden className="size-3.5 fill-current" />
            {formatDuration(video.durationSeconds)}
          </span>
        </div>
      )}
      {video.src && (
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          {(video.captionsStatus === 'pending' || video.captionsStatus === 'running') && (
            <LoaderCircleIcon aria-hidden className="size-3.5 animate-spin" />
          )}
          {captions}
        </p>
      )}
    </div>
  )
}
