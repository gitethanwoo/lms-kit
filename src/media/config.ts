/**
 * Where video goes and what processes it, read from the environment at
 * runtime. On AWS the OpenTofu stack sets these (infra/modules/lms-kit/app.tf);
 * `pnpm sandbox` sets the local equivalents (see sandbox/README.md).
 */
export function mediaConfig() {
  const env = process.env
  return {
    region: env.AWS_REGION || 'us-east-1',
    uploadsBucket: env.S3_UPLOADS_BUCKET || '',
    videoBucket: env.S3_VIDEO_BUCKET || '',
    /** Video lives under `<prefix>/<id>/` in its bucket and is served at `/<prefix>/<id>/`. */
    videoPrefix: env.VIDEO_PATH_PREFIX || 'video',
    eventsQueueUrl: env.MEDIA_EVENTS_QUEUE_URL || '',
    /** `mediaconvert` on AWS; `ffmpeg` runs encodes on this machine. */
    encoder: env.MEDIA_ENCODER === 'ffmpeg' ? ('ffmpeg' as const) : ('mediaconvert' as const),
    /** `transcribe` on AWS; `nano` runs Cohere Transcribe Nano on this machine; `none` skips captions. */
    captions: (['nano', 'none'].includes(env.MEDIA_CAPTIONS ?? '')
      ? env.MEDIA_CAPTIONS
      : 'transcribe') as 'transcribe' | 'nano' | 'none',
    /** `cloudfront` serves `/video/*` from the CDN with signed cookies; `app` serves it from here. */
    delivery: env.VIDEO_DELIVERY === 'app' ? ('app' as const) : ('cloudfront' as const),
    mediaConvert: {
      queueArn: env.MEDIACONVERT_QUEUE_ARN || '',
      roleArn: env.MEDIACONVERT_ROLE_ARN || '',
    },
    transcribeJobPrefix: env.TRANSCRIBE_JOB_PREFIX || 'folio-',
    cloudFront: {
      keyPairId: env.CLOUDFRONT_KEY_PAIR_ID || '',
      privateKey: env.CLOUDFRONT_PRIVATE_KEY || '',
    },
    /** Endpoints for S3-compatible and SQS-compatible stand-ins. Unset on AWS. */
    s3Endpoint: env.S3_ENDPOINT || '',
    sqsEndpoint: env.SQS_ENDPOINT || '',
  }
}

export type MediaConfig = ReturnType<typeof mediaConfig>

/** Video needs somewhere to put originals and results, and a queue for the results to come back on. */
export function videoEnabled(config = mediaConfig()) {
  return Boolean(config.uploadsBucket && config.videoBucket && config.eventsQueueUrl)
}
