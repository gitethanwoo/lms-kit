// @vitest-environment node
import { randomBytes } from 'node:crypto'

import config from '@/payload.config'
import { getPayload, type Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { migrateAuthSchema } from '@/auth/migrate'
import { seedDemo } from '@/lms/demo/seed'
import { courseIdFor, findVideo } from '@/lms/queries'
import {
  handleMediaEvent,
  transcriptionJobName,
  videoIdFromJobName,
  type MediaConvertEvent,
} from '@/media/events'
import { captionCues, paragraphs, toVtt, type TimedWord } from '@/media/vtt'

const words = (text: string, start = 0, gap = 0.3): TimedWord[] =>
  text
    .split(' ')
    .map((word, index) => ({ word, start: start + index * gap, end: start + index * gap + 0.25 }))

describe('captions', () => {
  it('starts a new cue at a sentence end, a pause, or when one gets long', () => {
    const cues = captionCues([
      ...words('Late afternoon is easy. The sun is low'),
      ...words('and every wall has an edge.', 5),
      ...words(
        'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen',
        9,
      ),
    ])
    expect(cues.map((cue) => cue.text)).toEqual([
      'Late afternoon is easy.',
      'The sun is low',
      'and every wall has an edge.',
      'one two three four five six seven eight nine ten eleven twelve',
      'thirteen fourteen fifteen sixteen',
    ])
    for (const cue of cues) expect(cue.text.length).toBeLessThanOrEqual(64)
  })

  it('writes WebVTT with hour timestamps', () => {
    const vtt = toVtt([{ word: 'Hello.', start: 3661.5, end: 3662.25 }])
    expect(vtt).toBe('WEBVTT\n\n1\n01:01:01.500 --> 01:01:02.250\nHello.\n')
  })

  it('splits a transcript into paragraphs of a few sentences', () => {
    expect(paragraphs('One. Two? Three! Four. Five', 2)).toEqual([
      'One. Two?',
      'Three! Four.',
      'Five',
    ])
  })

  it('finds the video a Transcribe job belongs to from its name', () => {
    expect(videoIdFromJobName(transcriptionJobName('42'))).toBe('42')
    expect(videoIdFromJobName('someone-else-42-1')).toBeUndefined()
  })
})

describe('media events', () => {
  let payload: Payload
  let courseId: number

  beforeAll(async () => {
    process.env.LMS_DEMO_PASSWORD ||= randomBytes(18).toString('base64url')
    await migrateAuthSchema()
    payload = await getPayload({ config: await config })
    if ((await courseIdFor('photographic-eye')) === undefined) await seedDemo(payload, 'submitted')
    courseId = Number(await courseIdFor('photographic-eye'))
  }, 120_000)

  async function encodingVideo(jobId: string) {
    return payload.create({
      collection: 'videos',
      data: {
        title: 'Event test',
        course: courseId,
        status: 'processing',
        original: {
          key: 'videos/test/original.mp4',
          filename: 'original.mp4',
          contentType: 'video/mp4',
          size: 1,
        },
        encode: { status: 'running', jobId },
        captions: { status: 'running' },
      },
      overrideAccess: true,
    })
  }

  const finished = (
    videoId: number,
    jobId: string,
    status: 'COMPLETE' | 'ERROR' = 'COMPLETE',
  ): MediaConvertEvent => ({
    source: 'aws.mediaconvert',
    'detail-type': 'MediaConvert Job State Change',
    detail: {
      jobId,
      status,
      userMetadata: { videoId: String(videoId) },
      errorMessage: status === 'ERROR' ? 'Unsupported codec.' : undefined,
      outputGroupDetails: [
        {
          type: 'HLS_GROUP',
          playlistFilePaths: [`s3://lms-video/video/${videoId}/hls/index.m3u8`],
          outputDetails: [
            { durationInMs: 271_600, videoDetails: { widthInPx: 640, heightInPx: 360 } },
            { durationInMs: 271_600, videoDetails: { widthInPx: 1280, heightInPx: 720 } },
          ],
        },
        {
          type: 'FILE_GROUP',
          outputDetails: [
            { outputFilePaths: [`s3://lms-video/video/${videoId}/poster/poster.0000000.jpg`] },
          ],
        },
      ],
    },
  })

  it('marks a video ready when its encode completes', async () => {
    const video = await encodingVideo('job-ready')
    await handleMediaEvent(payload, finished(video.id, 'job-ready'))

    const shown = await findVideo(String(video.id))
    expect(shown).toMatchObject({
      status: 'ready',
      durationSeconds: 272,
      src: `/video/${video.id}/hls/index.m3u8`,
      poster: { src: `/video/${video.id}/poster/poster.0000000.jpg`, width: 1280, height: 720 },
    })
  })

  it('records a failed encode, and ignores events for other jobs', async () => {
    const video = await encodingVideo('job-current')
    await handleMediaEvent(payload, finished(video.id, 'job-old', 'ERROR'))
    expect((await findVideo(String(video.id)))?.status).toBe('processing')

    await handleMediaEvent(payload, finished(video.id, 'job-current', 'ERROR'))
    const shown = await findVideo(String(video.id))
    expect(shown).toMatchObject({ status: 'failed', error: 'Unsupported codec.' })
    expect(shown?.src).toBeUndefined()
  })
})
