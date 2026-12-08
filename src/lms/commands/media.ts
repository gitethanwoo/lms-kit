import { HeadObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

import { s3Client } from '@/media/aws'
import { mediaConfig, videoEnabled } from '@/media/config'
import { originalKey } from '@/media/keys'

import { dbId, isDbId, lms, refId } from '../payload'
import { courseIdFor } from '../queries'
import { can, Forbidden, type Viewer } from '../viewer'
import { as, Invalid } from './shared'

/**
 * Lesson videos. The browser uploads the original straight to the uploads
 * bucket with a signed URL (one request, so it works the same on S3 and its
 * stand-ins), then tells the app it's done; the worker takes it from there.
 */

const maxBytes = 5 * 1024 ** 3 // S3's limit for a single upload request
const videoTypes = ['video/mp4', 'video/quicktime', 'video/webm', 'video/x-m4v', 'video/x-matroska']

function requireEdit(viewer: Viewer, courseSlug: string) {
  if (!can(viewer, courseSlug, 'editContent')) {
    throw new Forbidden('You can’t edit this course. Ask its instructor for editor access.')
  }
}

export async function createVideoUpload(
  viewer: Viewer,
  courseSlug: string,
  file: { name: unknown; type: unknown; size: unknown },
) {
  requireEdit(viewer, courseSlug)
  if (!videoEnabled()) {
    throw new Invalid(
      'Video isn’t set up here. Run the sandbox (`pnpm sandbox`) or deploy to AWS to add videos.',
    )
  }
  const name = typeof file.name === 'string' ? file.name.slice(0, 200) : ''
  const type = typeof file.type === 'string' ? file.type : ''
  const size = Number(file.size)
  if (!name || !videoTypes.includes(type))
    throw new Invalid('Choose a video file: MP4, MOV, WebM or MKV.')
  if (!Number.isFinite(size) || size <= 0 || size > maxBytes)
    throw new Invalid('Videos can be up to 5 GB.')

  const courseId = await courseIdFor(courseSlug)
  if (courseId === undefined) throw new Invalid('That course no longer exists.')
  const payload = await lms()
  const video = await payload.create({
    collection: 'videos',
    data: {
      title: name.replace(/\.[^.]+$/, ''),
      course: courseId,
      status: 'uploading',
      original: { key: 'pending', filename: name, contentType: type, size },
      encode: { status: 'pending' },
      captions: { status: 'pending' },
    },
    ...as(viewer),
  })
  const key = originalKey(String(video.id), name)
  await payload.update({
    collection: 'videos',
    id: video.id,
    data: { original: { ...video.original, key } },
    ...as(viewer),
  })

  const uploadUrl = await getSignedUrl(
    s3Client(),
    new PutObjectCommand({ Bucket: mediaConfig().uploadsBucket, Key: key, ContentType: type }),
    { expiresIn: 60 * 60 },
  )
  return { videoId: String(video.id), uploadUrl, contentType: type }
}

/** Checks the original arrived, then queues it for encoding and captions. */
export async function finishVideoUpload(viewer: Viewer, courseSlug: string, videoId: string) {
  requireEdit(viewer, courseSlug)
  const courseId = await courseIdFor(courseSlug)
  const payload = await lms()
  const video = isDbId(videoId)
    ? await payload.findByID({
        collection: 'videos',
        id: dbId(videoId),
        depth: 0,
        disableErrors: true,
        overrideAccess: true,
      })
    : null
  if (!video || refId(video.course) !== String(courseId))
    throw new Invalid('That upload wasn’t found. Choose the video again.')
  if (video.status !== 'uploading') return { videoId }

  try {
    await s3Client().send(
      new HeadObjectCommand({ Bucket: mediaConfig().uploadsBucket, Key: video.original.key }),
    )
  } catch {
    throw new Invalid('The video didn’t finish uploading. Choose it again.')
  }
  await payload.update({
    collection: 'videos',
    id: video.id,
    data: { status: 'processing' },
    ...as(viewer),
  })
  await payload.jobs.queue({
    task: 'process-video',
    input: { videoId: String(video.id) },
    overrideAccess: true,
  })
  return { videoId }
}
