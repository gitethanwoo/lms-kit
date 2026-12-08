import { GetObjectCommand } from '@aws-sdk/client-s3'

import { s3Client } from '@/media/aws'
import { watchableVideo } from '@/media/access'
import { mediaConfig } from '@/media/config'
import { getViewer } from '@/lms/viewer'

/**
 * Serves `/video/<id>/…` from the video bucket when the app delivers video
 * itself (the sandbox). On AWS, CloudFront answers this path before a request
 * reaches the app, checking the signed cookies `grantVideoAccess` set.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const config = mediaConfig()
  const { path } = await params
  if (
    config.delivery !== 'app' ||
    path.length < 2 ||
    path.some((part) => part === '..' || part === '.')
  ) {
    return new Response('Not found', { status: 404 })
  }
  const video = await watchableVideo(await getViewer(), path[0])
  if (!video) return new Response('Not found', { status: 404 })

  try {
    const object = await s3Client().send(
      new GetObjectCommand({
        Bucket: config.videoBucket,
        Key: `${config.videoPrefix}/${path.join('/')}`,
      }),
    )
    return new Response(object.Body?.transformToWebStream(), {
      headers: {
        'Content-Type': object.ContentType || 'application/octet-stream',
        ...(object.ContentLength ? { 'Content-Length': String(object.ContentLength) } : {}),
        'Cache-Control': 'private, max-age=3600',
      },
    })
  } catch {
    return new Response('Not found', { status: 404 })
  }
}
