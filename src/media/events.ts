import { GetObjectCommand } from '@aws-sdk/client-s3'
import {
  DeleteMessageCommand,
  ReceiveMessageCommand,
  SendMessageCommand,
} from '@aws-sdk/client-sqs'
import type { Payload } from 'payload'

import { keyOf, s3Client, sqsClient } from './aws'
import { mediaConfig } from './config'
import { videoKeys } from './keys'
import { paragraphs } from './vtt'

/**
 * Finished and failed encode and caption jobs arrive on the media events
 * queue as EventBridge events. On AWS, EventBridge rules put them there
 * (infra/modules/lms-kit/video.tf); in the sandbox, the local stand-ins post
 * the same events themselves. Either way the worker reads them here.
 */

/** The parts of "MediaConvert Job State Change" the app reads. */
export type MediaConvertEvent = {
  source: 'aws.mediaconvert'
  'detail-type': 'MediaConvert Job State Change'
  detail: {
    jobId: string
    status: 'COMPLETE' | 'ERROR' | 'CANCELED'
    userMetadata?: Record<string, string>
    errorMessage?: string
    outputGroupDetails?: {
      type: string
      playlistFilePaths?: string[]
      outputDetails?: {
        outputFilePaths?: string[]
        durationInMs?: number
        videoDetails?: { widthInPx?: number; heightInPx?: number }
      }[]
    }[]
  }
}

/** The parts of "Transcribe Job State Change" the app reads. */
export type TranscribeEvent = {
  source: 'aws.transcribe'
  'detail-type': 'Transcribe Job State Change'
  detail: {
    TranscriptionJobName: string
    TranscriptionJobStatus: 'COMPLETED' | 'FAILED'
    FailureReason?: string
  }
}

export type MediaEvent = MediaConvertEvent | TranscribeEvent

/** Puts an event on the queue, as EventBridge would. Only the sandbox stand-ins need this. */
export async function postMediaEvent(event: MediaEvent) {
  await sqsClient().send(
    new SendMessageCommand({
      QueueUrl: mediaConfig().eventsQueueUrl,
      MessageBody: JSON.stringify(event),
    }),
  )
}

/** `<prefix><videoId>-<timestamp>`: Transcribe events carry only the job name. */
export function transcriptionJobName(videoId: string) {
  return `${mediaConfig().transcribeJobPrefix}${videoId}-${Date.now()}`
}

export function videoIdFromJobName(name: string) {
  const prefix = mediaConfig().transcribeJobPrefix
  if (!name.startsWith(prefix)) return undefined
  const match = /^(.+)-\d+$/.exec(name.slice(prefix.length))
  return match?.[1]
}

async function readText(bucket: string, key: string) {
  const object = await s3Client().send(new GetObjectCommand({ Bucket: bucket, Key: key }))
  return (await object.Body?.transformToString()) ?? ''
}

async function findVideo(payload: Payload, id: string) {
  try {
    return await payload.findByID({ collection: 'videos', id, depth: 0, overrideAccess: true })
  } catch {
    return undefined
  }
}

async function onEncoded(payload: Payload, event: MediaConvertEvent) {
  const videoId = event.detail.userMetadata?.videoId
  const video = videoId ? await findVideo(payload, videoId) : undefined
  // Another app's job, or a video deleted since: nothing to do.
  if (!video || video.encode?.jobId !== event.detail.jobId) return

  if (event.detail.status !== 'COMPLETE') {
    await payload.update({
      collection: 'videos',
      id: video.id,
      data: {
        status: 'failed',
        encode: {
          ...video.encode,
          status: 'failed',
          error: event.detail.errorMessage || 'Encoding was canceled.',
        },
      },
      overrideAccess: true,
    })
    return
  }

  const groups = event.detail.outputGroupDetails ?? []
  const hls = groups.find((group) => group.type === 'HLS_GROUP')
  const frames = groups.find((group) => group.type === 'FILE_GROUP')
  const rendition = hls?.outputDetails?.reduce(
    (best, output) =>
      (output.videoDetails?.heightInPx ?? 0) > (best?.videoDetails?.heightInPx ?? 0)
        ? output
        : best,
    hls.outputDetails?.[0],
  )
  const keys = videoKeys(String(video.id))
  const manifest = hls?.playlistFilePaths?.[0] ? keyOf(hls.playlistFilePaths[0]) : keys.hlsManifest
  const poster = frames?.outputDetails?.[0]?.outputFilePaths?.[0]

  await payload.update({
    collection: 'videos',
    id: video.id,
    data: {
      status: 'ready',
      encode: { ...video.encode, status: 'complete', error: null },
      output: {
        ...video.output,
        hls: manifest,
        poster: poster ? keyOf(poster) : null,
        durationSeconds: rendition?.durationInMs ? Math.round(rendition.durationInMs / 1000) : null,
        width: rendition?.videoDetails?.widthInPx ?? null,
        height: rendition?.videoDetails?.heightInPx ?? null,
      },
    },
    overrideAccess: true,
  })
}

async function onTranscribed(payload: Payload, event: TranscribeEvent) {
  const name = event.detail.TranscriptionJobName
  const videoId = videoIdFromJobName(name)
  const video = videoId ? await findVideo(payload, videoId) : undefined
  if (!video || video.captions?.jobId !== name) return

  if (event.detail.TranscriptionJobStatus !== 'COMPLETED') {
    await payload.update({
      collection: 'videos',
      id: video.id,
      data: {
        captions: {
          ...video.captions,
          status: 'failed',
          error: event.detail.FailureReason || 'Transcription failed.',
        },
      },
      overrideAccess: true,
    })
    return
  }

  const config = mediaConfig()
  const folder = videoKeys(String(video.id)).captionsFolder
  const result = JSON.parse(await readText(config.videoBucket, `${folder}${name}.json`)) as {
    results?: { transcripts?: { transcript?: string }[] }
  }
  const transcript =
    result.results?.transcripts
      ?.map((part) => part.transcript ?? '')
      .join(' ')
      .trim() ?? ''

  await payload.update({
    collection: 'videos',
    id: video.id,
    data: {
      captions: { ...video.captions, status: 'complete', error: null },
      output: {
        ...video.output,
        captions: `${folder}${name}.vtt`,
        transcript: paragraphs(transcript).join('\n\n'),
      },
    },
    overrideAccess: true,
  })
}

export async function handleMediaEvent(payload: Payload, event: MediaEvent) {
  if (event.source === 'aws.mediaconvert') await onEncoded(payload, event)
  else if (event.source === 'aws.transcribe') await onTranscribed(payload, event)
}

let running = false

/**
 * Reads the media events queue until the process ends. Messages that fail are
 * left on the queue to be retried, and after five tries the queue moves them
 * to its dead-letter queue.
 */
export function startMediaEvents(payload: Payload) {
  const config = mediaConfig()
  if (running || !config.eventsQueueUrl) return
  running = true
  const sqs = sqsClient()
  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

  void (async () => {
    payload.logger.info('Reading media events')
    for (;;) {
      try {
        const { Messages = [] } = await sqs.send(
          new ReceiveMessageCommand({
            QueueUrl: config.eventsQueueUrl,
            MaxNumberOfMessages: 10,
            WaitTimeSeconds: 20,
          }),
        )
        for (const message of Messages) {
          try {
            await handleMediaEvent(payload, JSON.parse(message.Body ?? '{}') as MediaEvent)
            await sqs.send(
              new DeleteMessageCommand({
                QueueUrl: config.eventsQueueUrl,
                ReceiptHandle: message.ReceiptHandle,
              }),
            )
          } catch (error) {
            payload.logger.error({ err: error, msg: 'Media event failed; it will be retried' })
          }
        }
        // Stand-ins may answer at once rather than waiting for messages.
        if (Messages.length === 0) await sleep(2000)
      } catch (error) {
        payload.logger.error({ err: error, msg: 'Could not read media events' })
        await sleep(10_000)
      }
    }
  })()
}
