/**
 * `pnpm sandbox`: the whole app on this machine, with local stand-ins for the
 * AWS services it uses. See sandbox/README.md.
 *
 *   pnpm sandbox           start (sets up and seeds the sandbox database the first time)
 *   pnpm sandbox --reset   start over: a fresh database, demo and stored files
 */
import { execFile, spawn, type ChildProcess } from 'node:child_process'
import { existsSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

import { restore, startS3Mirror } from './s3-mirror'

const run = promisify(execFile)
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const data = path.join(root, 'sandbox/.data/s3')
const reset = process.argv.includes('--reset')

const ports = { app: Number(process.env.PORT ?? 3000), s3: 4007, emulate: 4017, mailpit: 8025 }
const database = 'lms_kit_sandbox'
const children: ChildProcess[] = []

function fail(message: string): never {
  console.error(`\n✗ ${message}\n`)
  process.exit(1)
}

async function has(command: string) {
  return run('which', [command]).then(
    () => true,
    () => false,
  )
}

function start(command: string, args: string[], env: NodeJS.ProcessEnv, quiet = false) {
  const child = spawn(command, args, { cwd: root, env, stdio: quiet ? 'ignore' : 'inherit' })
  children.push(child)
  return child
}

function finished(child: ChildProcess) {
  return new Promise<number>((resolve) => child.on('exit', (code) => resolve(code ?? 1)))
}

async function waitFor(url: string, what: string) {
  for (let attempt = 0; attempt < 60; attempt++) {
    if (
      await fetch(url).then(
        () => true,
        () => false,
      )
    )
      return
    await sleep(500)
  }
  fail(`${what} didn’t start.`)
}

function stop() {
  for (const child of children) child.kill('SIGTERM')
}
process.on('SIGINT', () => {
  stop()
  process.exit(0)
})
process.on('SIGTERM', () => {
  stop()
  process.exit(0)
})

// What it needs

for (const tool of ['docker', 'ffmpeg', 'ffprobe']) {
  if (!(await has(tool)))
    fail(
      `The sandbox needs ${tool}. ${tool === 'docker' ? 'Install Docker Desktop.' : 'Install it with `brew install ffmpeg`.'}`,
    )
}
const transcriber = path.join(root, 'sandbox/transcribe/.venv/bin/python')
const captions = existsSync(transcriber) ? 'nano' : 'none'
if (captions === 'none') {
  console.warn(
    '! Captions are off: run `pnpm sandbox:setup` once to install Cohere Transcribe Nano (Apple silicon).',
  )
}

for (const file of ['.env.local', '.env']) {
  if (existsSync(path.join(root, file))) process.loadEnvFile(path.join(root, file))
}
if (!process.env.DATABASE_URL) fail('Set DATABASE_URL in .env (copy .env.example).')
if (!process.env.LMS_DEMO_PASSWORD)
  fail('Set LMS_DEMO_PASSWORD in .env: the demo people sign in with it.')
const databaseUrl = new URL(process.env.DATABASE_URL)
databaseUrl.pathname = `/${database}`

// Postgres and Mailpit

console.log('• Starting Postgres and Mailpit')
await run(
  'docker',
  ['compose', '--profile', 'sandbox', 'up', '-d', '--wait', 'postgres', 'mailpit'],
  { cwd: root },
).catch((error: Error & { stderr?: string }) =>
  fail(`docker compose failed: ${error.stderr ?? error.message}`),
)
const psql = (sql: string) =>
  run('docker', ['compose', 'exec', '-T', 'postgres', 'psql', '-U', 'postgres', '-tAc', sql], {
    cwd: root,
  }).then(({ stdout }) => stdout.trim())
if (reset) {
  console.log('• Resetting the sandbox')
  await psql(`DROP DATABASE IF EXISTS ${database} WITH (FORCE)`)
  await rm(data, { recursive: true, force: true })
}
const fresh = (await psql(`SELECT 1 FROM pg_database WHERE datname = '${database}'`)) !== '1'
if (fresh) await psql(`CREATE DATABASE ${database}`)

// S3 and SQS: emulate, behind a proxy that keeps objects on disk

console.log('• Starting S3 and SQS (emulate)')
// It advertises the proxy's address, which is where queue URLs have to point.
start(
  'pnpm',
  [
    'exec',
    'emulate',
    'start',
    '-s',
    'aws',
    '-p',
    String(ports.emulate),
    '--base-url',
    `http://localhost:${ports.s3}`,
    '--config',
    'sandbox/emulate.yaml',
  ],
  process.env,
  true,
)
await waitFor(`http://127.0.0.1:${ports.emulate}/lms-uploads?list-type=2`, 'emulate')
const upstream = { host: '127.0.0.1', port: ports.emulate }
const restored = await restore(data, upstream)
if (restored) console.log(`  restored ${restored} stored files`)
await startS3Mirror({ port: ports.s3, upstream, data })

const s3 = `http://localhost:${ports.s3}`
const env: NodeJS.ProcessEnv = {
  ...process.env,
  DATABASE_URL: databaseUrl.toString(),
  APP_URL: `http://localhost:${ports.app}`,
  PORT: String(ports.app),
  // This one process serves the app and runs jobs and media events.
  LMS_ROLE: 'worker',
  AWS_REGION: 'us-east-1',
  S3_ENDPOINT: s3,
  S3_ACCESS_KEY_ID: 'sandbox',
  S3_SECRET_ACCESS_KEY: 'sandbox',
  S3_UPLOADS_BUCKET: 'lms-uploads',
  S3_VIDEO_BUCKET: 'lms-video',
  // emulate takes single-request uploads only.
  S3_CLIENT_UPLOADS: 'false',
  SQS_ENDPOINT: `${s3}/sqs`,
  MEDIA_EVENTS_QUEUE_URL: `${s3}/sqs/123456789012/lms-media-events`,
  MEDIA_ENCODER: 'ffmpeg',
  MEDIA_CAPTIONS: captions,
  VIDEO_DELIVERY: 'app',
  SMTP_URL: 'smtp://localhost:1025',
  SES_FROM_ADDRESS: '',
}

// The database, the first time

if (fresh) {
  console.log('• Setting up the sandbox database and demo')
  if ((await finished(start('pnpm', ['payload', 'migrate'], env))) !== 0) fail('Migrations failed.')
  if ((await finished(start('pnpm', ['seed'], env))) !== 0) fail('Seeding the demo failed.')
}

// The app

console.log(`
  Folio sandbox
  App        http://localhost:${ports.app}   (sign in as a demo person at /demo)
  Email      http://localhost:${ports.mailpit}
  S3 + SQS   ${s3}   (emulate; files kept in sandbox/.data)
  Video      ffmpeg encodes, ${captions === 'nano' ? 'Cohere Transcribe Nano captions' : 'no captions'}
`)
const app = start('pnpm', ['dev'], env)
const code = await finished(app)
stop()
process.exit(code)
