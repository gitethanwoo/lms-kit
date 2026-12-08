import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { access, mkdir, mkdtemp, readFile, rename, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'

import { PutObjectCommand } from '@aws-sdk/client-s3'
import type { Payload } from 'payload'

import { s3Client } from '../aws'
import { mediaConfig } from '../config'
import { originalKey } from '../keys'

const run = promisify(execFile)

/** As long as the lesson's video has always been in the demo, so saved places still fit. */
export const demoFootageSeconds = 272

const photos = [
  'lesson-still.jpg',
  'course-cover.jpg',
  'quiz-photograph.jpg',
  'first-submission.jpg',
  'revised-submission.jpg',
]
const fps = 24
const cacheDir = path.resolve(process.cwd(), 'sandbox/.cache')

/**
 * Makes the demo lesson's footage: the course photos, slowly zooming, with
 * each paragraph read aloud by the Mac's `say` voice a minute or so apart. The
 * result is cached, since it only changes with the narration.
 */
async function demoFootage(narration: string[], assets: string) {
  const name = createHash('sha1')
    .update(JSON.stringify([narration, photos, demoFootageSeconds]))
    .digest('hex')
    .slice(0, 12)
  const file = path.join(cacheDir, `demo-footage-${name}.mp4`)
  try {
    await access(file)
    return file
  } catch {}

  await run('which', ['say']).catch(() => {
    throw new Error('the narration needs macOS’s `say` command')
  })
  const work = await mkdtemp(path.join(tmpdir(), 'folio-footage-'))
  try {
    const voices = await Promise.all(
      narration.map(async (text, index) => {
        const voice = path.join(work, `voice-${index}.aiff`)
        await run('say', ['-o', voice, text])
        return voice
      }),
    )
    const each = demoFootageSeconds / photos.length
    const frames = Math.ceil(each * fps)
    const video = photos.map(
      (_, index) =>
        `[${index}:v]scale=2560:1440:force_original_aspect_ratio=increase,crop=2560:1440,` +
        `zoompan=z='min(zoom+0.0002,1.12)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1280x720:fps=${fps},setsar=1[v${index}]`,
    )
    const spacing = (demoFootageSeconds - 30) / Math.max(narration.length - 1, 1)
    const audio = voices.map(
      (_, index) =>
        `[${photos.length + index}:a]adelay=delays=${Math.round((4 + index * spacing) * 1000)}:all=1[a${index}]`,
    )
    const filter = [
      ...video,
      `${photos.map((_, index) => `[v${index}]`).join('')}concat=n=${photos.length}:v=1:a=0[v]`,
      ...audio,
      `${voices.map((_, index) => `[a${index}]`).join('')}amix=inputs=${voices.length}:normalize=0,apad[a]`,
    ].join(';')

    await mkdir(cacheDir, { recursive: true })
    const partial = `${file}.part.mp4`
    await run(
      'ffmpeg',
      [
        '-y',
        '-v',
        'error',
        ...photos.flatMap((photo) => ['-i', path.join(assets, photo)]),
        ...voices.flatMap((voice) => ['-i', voice]),
        '-filter_complex',
        filter,
        '-map',
        '[v]',
        '-map',
        '[a]',
        '-t',
        String(demoFootageSeconds),
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '23',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        '-b:a',
        '128k',
        '-ar',
        '48000',
        '-ac',
        '2',
        '-movflags',
        '+faststart',
        partial,
      ],
      { maxBuffer: 16 * 1024 * 1024 },
    )
    await rename(partial, file)
    return file
  } finally {
    await rm(work, { recursive: true, force: true })
  }
}

/**
 * Uploads the demo footage as the video's original and queues it, the way a
 * teacher's upload goes, so the worker encodes it and makes its captions.
 */
export async function processDemoFootage(
  payload: Payload,
  videoId: number,
  narration: string[],
  assets: string,
) {
  const file = await demoFootage(narration, assets)
  const filename = 'Finding light.mp4'
  const key = originalKey(String(videoId), filename)
  const { size } = await stat(file)
  await s3Client().send(
    new PutObjectCommand({
      Bucket: mediaConfig().uploadsBucket,
      Key: key,
      Body: await readFile(file),
      ContentType: 'video/mp4',
    }),
  )
  await payload.update({
    collection: 'videos',
    id: videoId,
    data: {
      status: 'processing',
      original: { key, filename, contentType: 'video/mp4', size },
      encode: { status: 'pending' },
      captions: { status: 'pending' },
    },
    overrideAccess: true,
  })
  await payload.jobs.queue({
    task: 'process-video',
    input: { videoId: String(videoId) },
    overrideAccess: true,
  })
}
