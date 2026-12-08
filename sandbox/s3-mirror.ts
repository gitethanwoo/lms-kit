import http from 'node:http'
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

/**
 * emulate keeps S3 in memory, so a restart would lose every upload. This sits
 * in front of it: requests pass straight through, and each object that's
 * stored or deleted is copied to (or removed from) a folder on disk. On start,
 * `restore` puts the folder's objects back.
 *
 *   data/objects/<bucket>/<key>      the object
 *   data/meta/<bucket>/<key>.json    its content type
 */

type Upstream = { host: string; port: number }

const objectsDir = (data: string) => path.join(data, 'objects')
const metaDir = (data: string) => path.join(data, 'meta')

/** `/bucket/key…` in path style, or nothing for bucket-level and SQS requests. */
function objectOf(url: URL) {
  const [, bucket, ...rest] = url.pathname.split('/')
  if (!bucket || bucket === 'sqs' || rest.length === 0 || rest.join('') === '') return undefined
  const key = rest.map(decodeURIComponent).join('/')
  if (key.split('/').some((part) => part === '..')) return undefined
  return { bucket, key }
}

function send(
  upstream: Upstream,
  method: string,
  pathAndQuery: string,
  headers: http.OutgoingHttpHeaders,
  body?: Buffer,
) {
  return new Promise<{ status: number; headers: http.IncomingHttpHeaders; body: Buffer }>(
    (resolve, reject) => {
      const request = http.request(
        { ...upstream, method, path: pathAndQuery, headers },
        (response) => {
          const chunks: Buffer[] = []
          response.on('data', (chunk: Buffer) => chunks.push(chunk))
          response.on('end', () =>
            resolve({
              status: response.statusCode ?? 502,
              headers: response.headers,
              body: Buffer.concat(chunks),
            }),
          )
          response.on('error', reject)
        },
      )
      request.on('error', reject)
      request.end(body)
    },
  )
}

async function save(data: string, upstream: Upstream, bucket: string, key: string) {
  // Read the object back rather than keep the request body, which the AWS SDK
  // may have sent in its chunked, signed encoding.
  const object = await send(
    upstream,
    'GET',
    `/${bucket}/${key.split('/').map(encodeURIComponent).join('/')}`,
    {},
  )
  if (object.status !== 200) return
  const file = path.join(objectsDir(data), bucket, key)
  const meta = path.join(metaDir(data), bucket, `${key}.json`)
  await mkdir(path.dirname(file), { recursive: true })
  await mkdir(path.dirname(meta), { recursive: true })
  await writeFile(file, object.body)
  await writeFile(meta, JSON.stringify({ contentType: object.headers['content-type'] }))
}

async function remove(data: string, bucket: string, key: string) {
  await rm(path.join(objectsDir(data), bucket, key), { force: true })
  await rm(path.join(metaDir(data), bucket, `${key}.json`), { force: true })
}

export function startS3Mirror({
  port,
  upstream,
  data,
}: {
  port: number
  upstream: Upstream
  data: string
}) {
  const server = http.createServer(async (req, res) => {
    try {
      const chunks: Buffer[] = []
      for await (const chunk of req) chunks.push(chunk as Buffer)
      const body = chunks.length ? Buffer.concat(chunks) : undefined
      const url = new URL(req.url ?? '/', 'http://sandbox')
      const result = await send(upstream, req.method ?? 'GET', req.url ?? '/', req.headers, body)
      res.writeHead(result.status, result.headers)
      res.end(result.body)

      if (result.status >= 300) return
      const object = objectOf(url)
      const method = req.method
      if (object && method === 'PUT' && !url.searchParams.has('partNumber')) {
        await save(data, upstream, object.bucket, object.key)
      } else if (object && method === 'POST' && url.searchParams.has('uploadId')) {
        await save(data, upstream, object.bucket, object.key)
      } else if (object && method === 'DELETE' && !url.searchParams.has('uploadId')) {
        await remove(data, object.bucket, object.key)
      } else if (method === 'POST' && url.searchParams.has('delete') && body) {
        const bucket = url.pathname.split('/')[1]
        for (const [, key] of body.toString().matchAll(/<Key>([^<]+)<\/Key>/g)) {
          await remove(
            data,
            bucket,
            key.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'),
          )
        }
      }
    } catch (error) {
      console.error('[sandbox s3]', error)
      if (!res.headersSent) res.writeHead(502).end()
    }
  })
  return new Promise<http.Server>((resolve) =>
    server.listen(port, '127.0.0.1', () => resolve(server)),
  )
}

/** Puts every object kept on disk back into the emulator. Returns how many. */
export async function restore(data: string, upstream: Upstream) {
  let count = 0
  const root = objectsDir(data)
  const entries = await readdir(root, { recursive: true, withFileTypes: true }).catch(() => [])
  for (const entry of entries) {
    if (!entry.isFile()) continue
    const file = path.join(entry.parentPath, entry.name)
    const [bucket, ...rest] = path.relative(root, file).split(path.sep)
    const key = rest.join('/')
    const meta = await readFile(path.join(metaDir(data), bucket, `${key}.json`), 'utf8')
      .then((text) => JSON.parse(text) as { contentType?: string })
      .catch(() => ({ contentType: undefined }))
    const result = await send(
      upstream,
      'PUT',
      `/${bucket}/${key.split('/').map(encodeURIComponent).join('/')}`,
      { 'content-type': meta.contentType ?? 'application/octet-stream' },
      await readFile(file),
    )
    if (result.status < 300) count++
  }
  return count
}
