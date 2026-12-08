import os from 'node:os'
import path from 'node:path'

/**
 * Where a collection keeps uploads on local disk. With S3 (S3_UPLOADS_BUCKET)
 * nothing is written there, but Payload still checks the folder for name
 * clashes, so it points somewhere empty: otherwise files from a local-disk run
 * of the same checkout would rename new uploads ("file-1.pdf").
 */
export function staticDir(slug: string) {
  return process.env.S3_UPLOADS_BUCKET ? path.join(os.tmpdir(), 'folio-s3-uploads', slug) : slug
}
