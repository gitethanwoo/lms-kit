import { mediaConfig } from './config'

/**
 * Where each piece of a video lives. Originals sit in the uploads bucket;
 * everything made from them sits in the video bucket under the path the CDN
 * (or, in the sandbox, the app) serves.
 */
export function videoKeys(videoId: string, config = mediaConfig()) {
  const base = `${config.videoPrefix}/${videoId}`
  return {
    base,
    /** MediaConvert names the manifest after this destination: `index.m3u8`. */
    hlsDestination: `${base}/hls/index`,
    hlsManifest: `${base}/hls/index.m3u8`,
    /** Frame captures are numbered: `poster.0000000.jpg`. */
    posterDestination: `${base}/poster/poster`,
    poster: `${base}/poster/poster.0000000.jpg`,
    /** Transcribe writes `<job>.json` and `<job>.vtt` here. */
    captionsFolder: `${base}/captions/`,
  }
}

export function originalKey(videoId: string, filename: string) {
  const safe =
    filename
      .normalize('NFKD')
      .replace(/[^\w.-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'video'
  return `videos/${videoId}/${safe}`
}

/** The path a browser loads a key in the video bucket from. */
export const videoPath = (key: string) => `/${key}`
