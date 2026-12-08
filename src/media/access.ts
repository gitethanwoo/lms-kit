import { getSignedCookies } from '@aws-sdk/cloudfront-signer'
import { cookies } from 'next/headers'

import { appOrigin } from '@/lib/app-url'
import { findVideo } from '@/lms/queries'
import type { VideoAsset } from '@/lms/types'
import { courseRole, isEnrolled, type Viewer } from '@/lms/viewer'

import { mediaConfig } from './config'

/** People who teach the video's course, and learners enrolled in it. */
export async function canWatch(viewer: Viewer | null, video: VideoAsset) {
  if (!viewer || !video.courseSlug) return false
  return (
    Boolean(courseRole(viewer, video.courseSlug)) || (await isEnrolled(viewer, video.courseSlug))
  )
}

/** The video `/video/<id>/…` belongs to, if the viewer may watch it. */
export async function watchableVideo(viewer: Viewer | null, videoId: string) {
  const video = await findVideo(videoId)
  return video && (await canWatch(viewer, video)) ? video : undefined
}

/**
 * Lets the browser load a video's files. With CloudFront this sets signed
 * cookies for `/video/<id>/` that last six hours; when the app serves video
 * itself it checks each request instead, so there's nothing to do. Call from a
 * server action or route handler, after `canWatch`.
 */
export async function grantVideoAccess(video: VideoAsset) {
  const config = mediaConfig()
  if (config.delivery !== 'cloudfront') return
  const path = `/${config.videoPrefix}/${video.id}/`
  const expires = Math.floor(Date.now() / 1000) + 6 * 60 * 60
  const signed = getSignedCookies({
    keyPairId: config.cloudFront.keyPairId,
    privateKey: config.cloudFront.privateKey,
    policy: JSON.stringify({
      Statement: [
        {
          Resource: `${appOrigin()}${path}*`,
          Condition: { DateLessThan: { 'AWS:EpochTime': expires } },
        },
      ],
    }),
  })
  const jar = await cookies()
  for (const [name, value] of Object.entries(signed)) {
    if (!value) continue
    jar.set(name, value, {
      path,
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      expires: new Date(expires * 1000),
    })
  }
}
