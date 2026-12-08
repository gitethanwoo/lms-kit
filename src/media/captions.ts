import { StartTranscriptionJobCommand, TranscribeClient } from '@aws-sdk/client-transcribe'

import { s3Uri } from './aws'
import { mediaConfig } from './config'
import { transcriptionJobName } from './events'
import { videoKeys } from './keys'
import { transcribeLocally } from './sandbox/nano'

let transcribe: TranscribeClient | undefined

/**
 * Starts captioning a video's original. Returns the job name, or undefined
 * when captions are turned off. The result arrives later as a media event.
 */
export async function startCaptions(videoId: string, originalKey: string, language = 'en-US') {
  const config = mediaConfig()
  if (config.captions === 'none') return undefined
  const jobName = transcriptionJobName(videoId)

  if (config.captions === 'nano') {
    transcribeLocally(videoId, originalKey, jobName, language)
    return jobName
  }

  transcribe ??= new TranscribeClient({ region: config.region })
  await transcribe.send(
    new StartTranscriptionJobCommand({
      TranscriptionJobName: jobName,
      Media: { MediaFileUri: s3Uri(config.uploadsBucket, originalKey) },
      LanguageCode: language as never,
      OutputBucketName: config.videoBucket,
      OutputKey: videoKeys(videoId, config).captionsFolder,
      Subtitles: { Formats: ['vtt'], OutputStartIndex: 1 },
    }),
  )
  return jobName
}
