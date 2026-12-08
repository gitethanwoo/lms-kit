'use server'

import { grantVideoAccess, watchableVideo } from '@/media/access'
import { isDbId } from '@/lms/payload'
import { getViewer } from '@/lms/viewer'

/**
 * Lets the browser fetch a video's files: with CloudFront, sets the signed
 * cookies for that video. Returns false when the viewer may not watch it.
 */
export async function prepareVideoAction(videoId: string) {
  if (!isDbId(videoId)) return false
  const video = await watchableVideo(await getViewer(), videoId)
  if (!video) return false
  await grantVideoAccess(video)
  return true
}
