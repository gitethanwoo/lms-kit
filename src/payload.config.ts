import { postgresAdapter } from '@payloadcms/db-postgres'
import { mcpPlugin } from '@payloadcms/plugin-mcp'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import { sharpTransformer } from '@payloadcms/transformer-sharp'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'

import { Users } from './collections/Users'
import { processVideo } from './jobs/process-video'
import { migrations } from './migrations'
import { Media } from './collections/Media'
import { Folders } from './collections/Folders'
import { Tags } from './collections/Tags'
import {
  Announcements,
  Assignments,
  Courses,
  CourseTeam,
  Documents,
  Enrollments,
  Lessons,
  QuizAttempts,
  Quizzes,
  SubmissionFiles,
  Submissions,
  Videos,
} from './collections/lms'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

/** Set on the worker ECS service. Locally, run `LMS_ROLE=worker pnpm dev` to process jobs. */
const isWorker = process.env.LMS_ROLE === 'worker'

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [
    Users,
    Courses,
    Lessons,
    Quizzes,
    Assignments,
    Documents,
    Videos,
    Enrollments,
    CourseTeam,
    Submissions,
    SubmissionFiles,
    QuizAttempts,
    Announcements,
    Media,
    Folders,
    Tags,
  ],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  serverURL: process.env.APP_URL || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
    // In production only the worker applies migrations, once, when it starts (see instrumentation.ts).
    prodMigrations: isWorker ? migrations : undefined,
  }),
  jobs: {
    // Every ten seconds, so a video starts processing soon after it's uploaded.
    autoRun: [{ allQueues: true, cron: '*/10 * * * * *' }],
    // Web servers never run jobs; the worker service does.
    shouldAutoRun: () => isWorker,
    tasks: [processVideo],
  },
  localization: {
    locales: [{ code: 'en', label: 'English' }],
    fallback: true,
    defaultLocale: 'en',
  },
  plugins: [mcpPlugin({})],
  storage: [
    // Uses S3 when S3_UPLOADS_BUCKET is set (emulate in the sandbox, S3 on AWS); local disk otherwise.
    // On AWS the ECS task role supplies credentials, so no keys are configured.
    s3Storage({
      enabled: Boolean(process.env.S3_UPLOADS_BUCKET),
      bucket: process.env.S3_UPLOADS_BUCKET || '',
      // Browsers upload straight to S3. The sandbox's stand-in takes uploads through the app instead.
      clientUploads: process.env.S3_CLIENT_UPLOADS !== 'false',
      collections: { documents: true, media: true, 'submission-files': true },
      signedDownloads: true,
      config: {
        region: process.env.AWS_REGION || 'us-east-1',
        ...(process.env.S3_ENDPOINT
          ? {
              endpoint: process.env.S3_ENDPOINT,
              forcePathStyle: true,
              credentials: {
                accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
                secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
              },
            }
          : {}),
      },
    }),
  ],
  upload: {
    transformers: [sharpTransformer()],
  },
})
