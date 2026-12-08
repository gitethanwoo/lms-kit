import type { TaskConfig } from 'payload'

import { startCaptions } from '@/media/captions'
import { startEncode } from '@/media/encode'

/**
 * Starts encoding and captioning an uploaded video. Both run elsewhere
 * (MediaConvert and Transcribe, or their sandbox stand-ins) and report back
 * through the media events queue, which the worker reads.
 */
export const processVideo: TaskConfig<'process-video'> = {
  slug: 'process-video',
  retries: 2,
  inputSchema: [{ name: 'videoId', type: 'text', required: true }],
  handler: async ({ input, req }) => {
    const payload = req.payload
    const video = await payload.findByID({
      collection: 'videos',
      id: input.videoId,
      depth: 0,
      overrideAccess: true,
      req,
    })
    const key = video.original.key

    const encodeJob = video.encode?.jobId ?? (await startEncode(String(video.id), key))
    await payload.update({
      collection: 'videos',
      id: video.id,
      data: { status: 'processing', encode: { status: 'running', jobId: encodeJob, error: null } },
      overrideAccess: true,
      req,
    })

    if (!video.captions?.jobId) {
      const captionsJob = await startCaptions(String(video.id), key)
      await payload.update({
        collection: 'videos',
        id: video.id,
        data: {
          captions: captionsJob
            ? { status: 'running', jobId: captionsJob, error: null }
            : { status: 'skipped' },
        },
        overrideAccess: true,
        req,
      })
    }
    return { output: {} }
  },
}
