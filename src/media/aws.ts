import { S3Client } from '@aws-sdk/client-s3'
import { SQSClient } from '@aws-sdk/client-sqs'

import { mediaConfig } from './config'

/**
 * AWS clients for media. On AWS the task role supplies credentials; against a
 * local stand-in (S3_ENDPOINT / SQS_ENDPOINT) the stand-in's keys are used.
 */
function standIn(endpoint: string) {
  return {
    endpoint,
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID || 'sandbox',
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || 'sandbox',
    },
  }
}

let s3: S3Client | undefined
let sqs: SQSClient | undefined

export function s3Client() {
  const config = mediaConfig()
  s3 ??= new S3Client({
    region: config.region,
    ...(config.s3Endpoint ? { ...standIn(config.s3Endpoint), forcePathStyle: true } : {}),
  })
  return s3
}

export function sqsClient() {
  const config = mediaConfig()
  sqs ??= new SQSClient({
    region: config.region,
    ...(config.sqsEndpoint ? standIn(config.sqsEndpoint) : {}),
  })
  return sqs
}

/** `s3://bucket/key` */
export const s3Uri = (bucket: string, key: string) => `s3://${bucket}/${key}`

/** The key of an `s3://bucket/key` URI. */
export function keyOf(uri: string) {
  const match = /^s3:\/\/[^/]+\/(.+)$/.exec(uri)
  return match ? match[1] : undefined
}
