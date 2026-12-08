import { CreateJobCommand, MediaConvertClient, type Output } from '@aws-sdk/client-mediaconvert'

import { s3Uri } from './aws'
import { mediaConfig } from './config'
import { videoKeys } from './keys'
import { encodeLocally } from './sandbox/ffmpeg'

/**
 * HLS renditions, smallest first. The sandbox's ffmpeg encode makes the same
 * ones so both produce the same files.
 */
export const renditions = [
  { name: '360p', height: 360, maxBitrate: 1_000_000, audioBitrate: 96_000 },
  { name: '720p', height: 720, maxBitrate: 3_500_000, audioBitrate: 128_000 },
] as const

let mediaConvert: MediaConvertClient | undefined

function hlsOutput(rendition: (typeof renditions)[number]): Output {
  return {
    NameModifier: `_${rendition.name}`,
    ContainerSettings: { Container: 'M3U8', M3u8Settings: {} },
    VideoDescription: {
      Height: rendition.height,
      ScalingBehavior: 'DEFAULT',
      CodecSettings: {
        Codec: 'H_264',
        H264Settings: {
          RateControlMode: 'QVBR',
          MaxBitrate: rendition.maxBitrate,
          QvbrSettings: { QvbrQualityLevel: 7 },
          SceneChangeDetect: 'TRANSITION_DETECTION',
          GopSize: 2,
          GopSizeUnits: 'SECONDS',
        },
      },
    },
    AudioDescriptions: [
      {
        AudioSourceName: 'Audio Selector 1',
        CodecSettings: {
          Codec: 'AAC',
          AacSettings: {
            Bitrate: rendition.audioBitrate,
            CodingMode: 'CODING_MODE_2_0',
            SampleRate: 48_000,
          },
        },
      },
    ],
  }
}

/** Starts a MediaConvert job: HLS in two sizes, and one frame for the poster. Returns the job id. */
async function encodeWithMediaConvert(videoId: string, originalKey: string) {
  const config = mediaConfig()
  const keys = videoKeys(videoId, config)
  mediaConvert ??= new MediaConvertClient({ region: config.region })
  const { Job } = await mediaConvert.send(
    new CreateJobCommand({
      Queue: config.mediaConvert.queueArn,
      Role: config.mediaConvert.roleArn,
      UserMetadata: { videoId },
      Settings: {
        TimecodeConfig: { Source: 'ZEROBASED' },
        Inputs: [
          {
            FileInput: s3Uri(config.uploadsBucket, originalKey),
            TimecodeSource: 'ZEROBASED',
            AudioSelectors: { 'Audio Selector 1': { DefaultSelection: 'DEFAULT' } },
            VideoSelector: {},
          },
        ],
        OutputGroups: [
          {
            Name: 'HLS',
            OutputGroupSettings: {
              Type: 'HLS_GROUP_SETTINGS',
              HlsGroupSettings: {
                Destination: s3Uri(config.videoBucket, keys.hlsDestination),
                SegmentLength: 6,
                MinSegmentLength: 0,
                DirectoryStructure: 'SINGLE_DIRECTORY',
                ManifestDurationFormat: 'INTEGER',
              },
            },
            Outputs: renditions.map(hlsOutput),
          },
          {
            Name: 'Poster',
            OutputGroupSettings: {
              Type: 'FILE_GROUP_SETTINGS',
              FileGroupSettings: { Destination: s3Uri(config.videoBucket, keys.posterDestination) },
            },
            Outputs: [
              {
                ContainerSettings: { Container: 'RAW' },
                VideoDescription: {
                  Height: 720,
                  CodecSettings: {
                    Codec: 'FRAME_CAPTURE',
                    // The first frame. Instructors can choose their own poster instead.
                    FrameCaptureSettings: {
                      FramerateNumerator: 1,
                      FramerateDenominator: 1,
                      MaxCaptures: 1,
                      Quality: 80,
                    },
                  },
                },
              },
            ],
          },
        ],
      },
    }),
  )
  if (!Job?.Id) throw new Error('MediaConvert did not return a job id.')
  return Job.Id
}

/**
 * Starts encoding a video's original. Returns at once with a job id; the
 * result arrives later as a media event.
 */
export function startEncode(videoId: string, originalKey: string) {
  return mediaConfig().encoder === 'ffmpeg'
    ? encodeLocally(videoId, originalKey)
    : encodeWithMediaConvert(videoId, originalKey)
}
