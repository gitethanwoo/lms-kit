import { execFile } from 'node:child_process'
import { createWriteStream } from 'node:fs'
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { promisify } from 'node:util'

import { GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3'

import { s3Client, s3Uri } from '../aws'
import { mediaConfig } from '../config'
import { postMediaEvent } from '../events'
import { videoKeys } from '../keys'

const run = promisify(execFile)

/**
 * The sandbox's MediaConvert: ffmpeg on this machine makes the same HLS
 * renditions and poster frame, writes them to the video bucket, and reports
 * the job the way MediaConvert does, through the media events queue.
 */

const ladder = [
  { name: '360p', height: 360, videoBitrate: '800k', audioBitrate: '96k' },
  { name: '720p', height: 720, videoBitrate: '2800k', audioBitrate: '128k' },
]

const contentTypes: Record<string, string> = {
  '.m3u8': 'application/vnd.apple.mpegurl',
  '.ts': 'video/mp2t',
  '.jpg': 'image/jpeg',
}

export async function download(bucket: string, key: string, file: string) {
  const object = await s3Client().send(new GetObjectCommand({ Bucket: bucket, Key: key }))
  await pipeline(object.Body as Readable, createWriteStream(file))
}

async function probe(file: string) {
  const { stdout } = await run('ffprobe', [
    '-v',
    'error',
    '-show_entries',
    'format=duration:stream=codec_type,width,height',
    '-of',
    'json',
    file,
  ])
  const info = JSON.parse(stdout) as {
    format?: { duration?: string }
    streams?: { codec_type?: string; width?: number; height?: number }[]
  }
  const video = info.streams?.find((stream) => stream.codec_type === 'video')
  return {
    duration: Number(info.format?.duration ?? 0),
    height: video?.height ?? 0,
    width: video?.width ?? 0,
    hasAudio: Boolean(info.streams?.some((stream) => stream.codec_type === 'audio')),
  }
}

async function encode(videoId: string, originalKey: string, jobId: string) {
  const config = mediaConfig()
  const keys = videoKeys(videoId, config)
  const work = await mkdtemp(path.join(tmpdir(), 'folio-encode-'))
  try {
    const input = path.join(work, 'original')
    await download(config.uploadsBucket, originalKey, input)
    const source = await probe(input)
    if (!source.height) throw new Error('That file has no video in it.')

    // Never upscale: a 480p original gets 360p and its own 480p.
    const sizes = ladder.filter((rung) => rung.height < source.height)
    const top = ladder.find((rung) => rung.height >= source.height) ?? ladder[ladder.length - 1]
    sizes.push({ ...top, height: Math.min(top.height, source.height - (source.height % 2)) })

    const out = path.join(work, 'out')
    await mkdir(out)
    for (const rung of sizes) {
      await run(
        'ffmpeg',
        [
          '-v',
          'error',
          '-y',
          '-i',
          input,
          '-vf',
          `scale=-2:${rung.height}`,
          '-c:v',
          'libx264',
          '-preset',
          'veryfast',
          '-b:v',
          rung.videoBitrate,
          '-maxrate',
          rung.videoBitrate,
          '-bufsize',
          rung.videoBitrate,
          '-g',
          '48',
          '-keyint_min',
          '48',
          '-sc_threshold',
          '0',
          ...(source.hasAudio
            ? ['-c:a', 'aac', '-b:a', rung.audioBitrate, '-ar', '48000', '-ac', '2']
            : ['-an']),
          '-f',
          'hls',
          '-hls_time',
          '6',
          '-hls_playlist_type',
          'vod',
          '-hls_segment_filename',
          path.join(out, `index_${rung.name}_%05d.ts`),
          path.join(out, `index_${rung.name}.m3u8`),
        ],
        { maxBuffer: 1 << 24 },
      )
    }

    const master = ['#EXTM3U', '#EXT-X-VERSION:3']
    for (const rung of sizes) {
      const bandwidth = (parseInt(rung.videoBitrate) + parseInt(rung.audioBitrate)) * 1000
      const width = Math.round((source.width * rung.height) / source.height / 2) * 2
      master.push(
        `#EXT-X-STREAM-INF:BANDWIDTH=${bandwidth},RESOLUTION=${width}x${rung.height}`,
        `index_${rung.name}.m3u8`,
      )
    }
    await writeFile(path.join(out, 'index.m3u8'), master.join('\n') + '\n')

    const poster = path.join(work, 'poster.jpg')
    await run('ffmpeg', [
      '-v',
      'error',
      '-y',
      '-ss',
      String(Math.min(2, source.duration / 2)),
      '-i',
      input,
      '-frames:v',
      '1',
      '-vf',
      'scale=-2:720',
      poster,
    ])

    const s3 = s3Client()
    const hlsFolder = keys.hlsManifest.slice(0, keys.hlsManifest.lastIndexOf('/') + 1)
    for (const name of await readdir(out)) {
      await s3.send(
        new PutObjectCommand({
          Bucket: config.videoBucket,
          Key: hlsFolder + name,
          Body: await readFile(path.join(out, name)),
          ContentType: contentTypes[path.extname(name)],
        }),
      )
    }
    await s3.send(
      new PutObjectCommand({
        Bucket: config.videoBucket,
        Key: keys.poster,
        Body: await readFile(poster),
        ContentType: 'image/jpeg',
      }),
    )

    const best = sizes[sizes.length - 1]
    await postMediaEvent({
      source: 'aws.mediaconvert',
      'detail-type': 'MediaConvert Job State Change',
      detail: {
        jobId,
        status: 'COMPLETE',
        userMetadata: { videoId },
        outputGroupDetails: [
          {
            type: 'HLS_GROUP',
            playlistFilePaths: [s3Uri(config.videoBucket, keys.hlsManifest)],
            outputDetails: sizes.map((rung) => ({
              outputFilePaths: [s3Uri(config.videoBucket, `${hlsFolder}index_${rung.name}.m3u8`)],
              durationInMs: Math.round(source.duration * 1000),
              videoDetails: {
                widthInPx: Math.round((source.width * rung.height) / source.height / 2) * 2,
                heightInPx: rung.height,
              },
            })),
          },
          {
            type: 'FILE_GROUP',
            outputDetails: [
              {
                outputFilePaths: [s3Uri(config.videoBucket, keys.poster)],
                durationInMs: Math.round(source.duration * 1000),
                videoDetails: { heightInPx: Math.min(720, best.height) },
              },
            ],
          },
        ],
      },
    })
  } finally {
    await rm(work, { recursive: true, force: true })
  }
}

/** Starts an encode in the background, like CreateJob, and returns its job id. */
export async function encodeLocally(videoId: string, originalKey: string) {
  const jobId = `sandbox-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  encode(videoId, originalKey, jobId).catch(async (error: unknown) => {
    console.error('[sandbox encode] failed', error)
    await postMediaEvent({
      source: 'aws.mediaconvert',
      'detail-type': 'MediaConvert Job State Change',
      detail: {
        jobId,
        status: 'ERROR',
        userMetadata: { videoId },
        errorMessage: error instanceof Error ? error.message : String(error),
      },
    }).catch(() => {})
  })
  return jobId
}
