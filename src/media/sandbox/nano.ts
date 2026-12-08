import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'

import { PutObjectCommand } from '@aws-sdk/client-s3'

import { s3Client } from '../aws'
import { mediaConfig } from '../config'
import { postMediaEvent } from '../events'
import { videoKeys } from '../keys'
import { toVtt, type TimedWord } from '../vtt'
import { download } from './ffmpeg'

const run = promisify(execFile)

/**
 * The sandbox's Amazon Transcribe: Cohere Transcribe 2 Nano on this machine
 * (sandbox/transcribe, set up by `pnpm sandbox:setup`). It writes the same two
 * files Transcribe would, `<job>.json` and `<job>.vtt`, and reports the job
 * through the media events queue.
 */

const project = path.resolve(process.cwd(), 'sandbox/transcribe')
const python = path.join(project, '.venv/bin/python')

async function transcribe(videoId: string, originalKey: string, jobName: string, language: string) {
  if (!existsSync(python))
    throw new Error('The sandbox transcriber isn’t set up. Run `pnpm sandbox:setup`.')
  const config = mediaConfig()
  const work = await mkdtemp(path.join(tmpdir(), 'folio-captions-'))
  try {
    const input = path.join(work, 'original')
    const audio = path.join(work, 'audio.wav')
    await download(config.uploadsBucket, originalKey, input)
    await run('ffmpeg', [
      '-v',
      'error',
      '-y',
      '-i',
      input,
      '-vn',
      '-ac',
      '1',
      '-ar',
      '16000',
      audio,
    ])
    const { stdout } = await run(
      python,
      [path.join(project, 'transcribe.py'), audio, '--language', language.slice(0, 2)],
      {
        maxBuffer: 1 << 26,
        timeout: 30 * 60_000,
      },
    )
    const result = JSON.parse(stdout) as { text: string; words: TimedWord[] }

    // Shaped like Transcribe's output, as far as the app reads it.
    const json = {
      jobName,
      status: 'COMPLETED',
      results: { transcripts: [{ transcript: result.text }] },
    }
    const folder = videoKeys(videoId, config).captionsFolder
    const s3 = s3Client()
    await s3.send(
      new PutObjectCommand({
        Bucket: config.videoBucket,
        Key: `${folder}${jobName}.json`,
        Body: JSON.stringify(json),
        ContentType: 'application/json',
      }),
    )
    await s3.send(
      new PutObjectCommand({
        Bucket: config.videoBucket,
        Key: `${folder}${jobName}.vtt`,
        Body: toVtt(result.words),
        ContentType: 'text/vtt',
      }),
    )

    await postMediaEvent({
      source: 'aws.transcribe',
      'detail-type': 'Transcribe Job State Change',
      detail: { TranscriptionJobName: jobName, TranscriptionJobStatus: 'COMPLETED' },
    })
  } finally {
    await rm(work, { recursive: true, force: true })
  }
}

/** Starts captioning in the background, like StartTranscriptionJob. */
export function transcribeLocally(
  videoId: string,
  originalKey: string,
  jobName: string,
  language: string,
) {
  transcribe(videoId, originalKey, jobName, language).catch(async (error: unknown) => {
    console.error('[sandbox captions] failed', error)
    await postMediaEvent({
      source: 'aws.transcribe',
      'detail-type': 'Transcribe Job State Change',
      detail: {
        TranscriptionJobName: jobName,
        TranscriptionJobStatus: 'FAILED',
        FailureReason: error instanceof Error ? error.message : String(error),
      },
    }).catch(() => {})
  })
}
