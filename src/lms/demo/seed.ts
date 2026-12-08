import { sql } from '@payloadcms/db-postgres'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { CollectionSlug, Payload } from 'payload'

import { getAuth } from '@/auth/auth'
import { mediaConfig } from '@/media/config'
import { demoFootageSeconds, processDemoFootage } from '@/media/sandbox/demo-footage'
import type { Media, SubmissionFile, User } from '@/payload-types'

import { zonedToUtc } from '../time'
import { atOrAfter, defaultMoment, type Moment } from './moments'
import { demoCourseSlugs, demoPassword, demoPeople, type DemoPerson } from './people'
import { simplePdf } from './pdf'

/**
 * The demo: the cast and course from the flow atlas, with the atlas's
 * continuity errors corrected. Dates sit in the week the Light study is due,
 * Friday 11 December 2026, on the app's clock (see `../time`).
 *
 * `seedDemo` rebuilds the demo courses and people from scratch. Anything else
 * in the database is left alone. `applyMoment` then moves Maya to a point on
 * her journey; the screen index uses it to show each screen in its state.
 *
 * Demo people sign in with `LMS_DEMO_PASSWORD` (see `./people`).
 */

const dirname = path.dirname(fileURLToPath(import.meta.url))
const assets = path.join(dirname, 'assets')

// Dates

/**
 * The demo is written as December 2026, ending when Nora returns Maya's grade.
 * Seeding moves the whole story by whole days so that moment is the latest
 * time of day it can be without passing now: everything in it has happened,
 * deadlines still to come are ahead, and anything saved after seeding sorts
 * as the newest version.
 */
const storyStart = '2026-11-18T10:00' // the course is created
const storyEnd = '2026-12-11T10:05' // the grade is returned
const day = 24 * 60 * 60 * 1000
let shiftDays = 0

function shiftWallClock(wallClock: string, days: number) {
  const [date, time] = wallClock.split('T')
  const shifted = new Date(Date.parse(`${date}T00:00:00Z`) + days * day).toISOString().slice(0, 10)
  return `${shifted}T${time}`
}

/** A demo wall-clock time, moved with the story. */
const at = (wallClock: string) => zonedToUtc(shiftWallClock(wallClock, shiftDays))

/** Moves the story so it ends before `now`. */
function shiftStoryTo(now: number) {
  let days = Math.floor((now - Date.parse(zonedToUtc(storyEnd))) / day) + 1
  while (Date.parse(zonedToUtc(shiftWallClock(storyEnd, days))) > now) days -= 1
  shiftDays = days
}

/** Reads the move a seed made from when it says the course was created. */
function shiftStoryFrom(courseCreatedAt: string) {
  shiftDays = Math.round((Date.parse(courseCreatedAt) - Date.parse(zonedToUtc(storyStart))) / day)
}

// Demo content that changes along Maya's journey

const mayaWork = () => ({
  note: 'I waited for the figure to cross the shadow.',
  firstAt: at('2026-12-10T09:14'),
  revisionRequestAt: at('2026-12-10T11:20'),
  revisionRequest: 'Keep the figure inside the edge of the light.',
  secondAt: at('2026-12-10T15:40'),
  gradedAt: at(storyEnd),
  grade: 'The figure now sits clearly inside the light.',
})

// Helpers

type Ctx = { payload: Payload; users: Record<DemoPerson, User> }

const trusted = { overrideAccess: true } as const

async function findOne<C extends CollectionSlug>(
  payload: Payload,
  collection: C,
  where: Parameters<Payload['find']>[0]['where'],
) {
  const result = await payload.find({ collection, where, limit: 1, depth: 0, ...trusted })
  return result.docs[0]
}

const tableFor = (collection: CollectionSlug) => collection.replace(/-/g, '_')

/**
 * Moves a document's latest save to `iso`, so the demo history reads like it
 * happened over the past weeks. `main` also stamps the document itself (set it
 * when the save published, or the document has never been published).
 */
async function stamp(
  payload: Payload,
  collection: CollectionSlug,
  id: number,
  iso: string,
  { main = false, created = false } = {},
) {
  const table = tableFor(collection)
  const versions = sql.identifier(`_${table}_v`)
  const drizzle = payload.db.drizzle
  await drizzle.execute(sql`
    update ${versions} set updated_at = ${iso}, version_updated_at = ${iso}
      ${created ? sql`, created_at = ${iso}, version_created_at = ${iso}` : sql``}
    where id = (select max(id) from ${versions} where parent_id = ${id})`)
  const sets = [main && sql`updated_at = ${iso}`, created && sql`created_at = ${iso}`].filter(
    (set) => set !== false,
  )
  if (sets.length) {
    await drizzle.execute(
      sql`update ${sql.identifier(table)} set ${sql.join(sets, sql`, `)} where id = ${id}`,
    )
  }
}

async function imageFile(name: string) {
  const data = await fs.readFile(path.join(assets, name))
  return { data, mimetype: 'image/jpeg', name, size: data.byteLength }
}

/** Reuses an upload with the same filename, so reseeding doesn't pile up files. */
async function upsertMedia(payload: Payload, file: string, alt: string): Promise<Media> {
  const existing = await findOne(payload, 'media', { filename: { equals: file } })
  if (existing) return existing as Media
  return payload.create({
    collection: 'media',
    data: { alt },
    file: await imageFile(file),
    ...trusted,
  })
}

async function upsertSubmissionFile(
  payload: Payload,
  owner: User,
  source: string,
  name: string,
  alt: string,
): Promise<SubmissionFile> {
  const existing = await findOne(payload, 'submission-files', {
    filename: { equals: name },
    owner: { equals: owner.id },
  })
  if (existing) return existing as SubmissionFile
  const file = await imageFile(source)
  return payload.create({
    collection: 'submission-files',
    data: { alt, owner: owner.id },
    file: { ...file, name },
    user: owner,
    ...trusted,
  })
}

async function upsertDocument(payload: Payload, name: string, pages: string[], preview: Media) {
  const existing = await findOne(payload, 'documents', { filename: { equals: name } })
  if (existing) return existing
  const data = simplePdf(name.replace(/\.pdf$/, ''), pages)
  return payload.create({
    collection: 'documents',
    data: { pages: pages.length, preview: preview.id },
    file: { data, mimetype: 'application/pdf', name, size: data.byteLength },
    ...trusted,
  })
}

// People

async function upsertPeople(payload: Payload): Promise<Record<DemoPerson, User>> {
  const password = demoPassword()
  if (!password) throw new Error('Set LMS_DEMO_PASSWORD to seed the demo.')
  const auth = getAuth()
  const context = await auth.$context
  const users = {} as Record<DemoPerson, User>

  for (const [key, person] of Object.entries(demoPeople) as [
    DemoPerson,
    (typeof demoPeople)[DemoPerson],
  ][]) {
    // The sign-in account, in Better Auth.
    const found = await context.internalAdapter.findUserByEmail(person.email)
    if (found) {
      await context.internalAdapter.updatePassword(
        found.user.id,
        await context.password.hash(password),
      )
      await context.internalAdapter.updateUser(found.user.id, {
        emailVerified: true,
        name: person.name,
      })
    } else {
      await auth.api.signUpEmail({ body: { email: person.email, name: person.name, password } })
      await context.internalAdapter.updateUserByEmail(person.email, { emailVerified: true })
    }

    // The Payload user, linked to the account on first sign-in.
    const existing = await findOne(payload, 'users', { email: { equals: person.email } })
    users[key] = existing
      ? await payload.update({
          collection: 'users',
          id: existing.id,
          data: { name: person.name, role: person.role },
          ...trusted,
        })
      : await payload.create({
          collection: 'users',
          data: { email: person.email, name: person.name, role: person.role },
          ...trusted,
        })
  }
  return users
}

// Removing the previous demo

async function removeDemoCourses(payload: Payload, users: Record<DemoPerson, User>) {
  const demoUserIds = Object.values(users).map((user) => user.id)
  for (const slug of demoCourseSlugs) {
    const courses = await payload.find({
      collection: 'courses',
      where: { slug: { equals: slug } },
      depth: 0,
      draft: true,
      limit: 0,
      ...trusted,
    })
    for (const course of courses.docs) {
      const inCourse = { course: { equals: course.id } }
      const assignments = await payload.find({
        collection: 'assignments',
        where: inCourse,
        depth: 0,
        limit: 0,
        ...trusted,
      })
      const quizzes = await payload.find({
        collection: 'quizzes',
        where: inCourse,
        depth: 0,
        limit: 0,
        ...trusted,
      })
      if (assignments.docs.length) {
        await payload.delete({
          collection: 'submissions',
          where: { assignment: { in: assignments.docs.map((doc) => doc.id) } },
          ...trusted,
        })
      }
      if (quizzes.docs.length) {
        await payload.delete({
          collection: 'quiz-attempts',
          where: { quiz: { in: quizzes.docs.map((doc) => doc.id) } },
          ...trusted,
        })
      }
      // Everything that points at the course goes first: deleting the course
      // would clear those references and leave its content behind.
      for (const collection of [
        'enrollments',
        'course-team',
        'announcements',
        'lessons',
        'videos',
        'quizzes',
        'assignments',
      ] as const) {
        await payload.delete({ collection, where: inCourse, ...trusted })
      }
      await payload.delete({ collection: 'courses', id: course.id, ...trusted })
    }
  }
  // Photos the demo people uploaded while someone tried the demo. The ones the
  // seed hands in are kept and reused.
  await payload.delete({
    collection: 'submission-files',
    where: {
      owner: { in: demoUserIds },
      filename: { not_in: seededUploads },
    },
    ...trusted,
  })
}

const seededUploads = ['Market corner.jpg', 'Afternoon steps.jpg', 'Afternoon steps v2.jpg']

/** What Nora says in the demo video, which the sandbox turns into captions. */
const demoNarration = [
  'Late afternoon is the easiest time to see light. The sun is low, and every wall has an edge.',
  'Walk until you find the line where the sunlight stops. Stand on it.',
  'Notice how the stone changes colour across that line. That change is what your camera records.',
  'Before the next lesson, take three photographs along that line, and hand in your favourite.',
]

// The courses

export async function seedDemo(payload: Payload, moment: Moment = defaultMoment) {
  shiftStoryTo(Date.now())
  const users = await upsertPeople(payload)
  const ctx: Ctx = { payload, users }
  const { nora, jules, theo, maya, alex, sam } = users
  await removeDemoCourses(payload, users)

  const media = {
    courseCover: await upsertMedia(
      payload,
      'course-cover.jpg',
      'Sunlit ochre stairway with a sharp triangular shadow',
    ),
    lessonStill: await upsertMedia(payload, 'lesson-still.jpg', 'Ochre stairway in afternoon sun'),
    quizPhotograph: await upsertMedia(
      payload,
      'quiz-photograph.jpg',
      'Hard sunlight casting a crisp shadow on an ochre wall',
    ),
  }
  const journal = await upsertDocument(
    payload,
    'Light journal.pdf',
    ['Where did you find the edge of the light today?', 'Sketch the shadow it made.'],
    media.courseCover,
  )
  const journalV2 = await upsertDocument(
    payload,
    'Light journal v2.pdf',
    [
      'Where did you find the edge of the light today?',
      'Sketch the shadow it made.',
      'Note the time and where the sun was.',
    ],
    media.lessonStill,
  )

  // The Photographic Eye: created in November, published on 1 December.
  const course = await payload.create({
    collection: 'courses',
    data: {
      title: 'The Photographic Eye',
      slug: 'photographic-eye',
      instructor: nora.id,
      summary: 'Read light, shape a frame, and tell a story with one photograph.',
      outcomes: [
        { text: 'Find the boundary between light and shadow' },
        { text: 'Build a deliberate composition' },
      ],
      prerequisite: 'Bring any camera, including a phone.',
      cover: media.courseCover.id,
      modules: [{ title: 'Learning to see' }],
    },
    draft: true,
    user: nora,
    ...trusted,
  })
  await stamp(payload, 'courses', course.id, at(storyStart), { main: true, created: true })

  for (const [member, role] of [
    [nora, 'instructor'],
    [jules, 'editor'],
    [theo, 'grader'],
  ] as const) {
    await payload.create({
      collection: 'course-team',
      data: { course: course.id, member: member.id, role },
      ...trusted,
    })
  }

  const text = (body: string) => ({ blockType: 'text' as const, body })
  // The lesson video. Without the video pipeline it's the still and a length;
  // in the sandbox, demo footage goes through the same upload and encoding a
  // teacher's video does.
  const lessonVideo = await payload.create({
    collection: 'videos',
    data: {
      title: 'Finding light',
      course: course.id,
      status: 'ready',
      poster: media.lessonStill.id,
      original: { key: 'demo', filename: 'Finding light.mp4', contentType: 'video/mp4', size: 0 },
      output: { durationSeconds: demoFootageSeconds },
      encode: { status: 'complete' },
      captions: { status: 'skipped' },
    },
    ...trusted,
  })
  if (mediaConfig().encoder === 'ffmpeg') {
    await processDemoFootage(
      payload,
      lessonVideo.id,
      demoNarration,
      path.join(dirname, 'assets'),
    ).catch((error) =>
      console.warn(`The demo video wasn't encoded, so the lesson shows its still: ${error}`),
    )
  }
  const video = { blockType: 'video' as const, video: lessonVideo.id }
  const fileBlock = (document: { id: number }) => ({
    blockType: 'file' as const,
    document: document.id,
  })

  const gettingStarted = await payload.create({
    collection: 'lessons',
    data: {
      title: 'Getting started',
      slug: 'getting-started',
      course: course.id,
      intro: 'Meet Nora and prepare your camera.',
      format: 'reading',
      blocks: [
        text(
          'This course asks you to slow down and look. Any camera works, including the one on your phone.',
        ),
        text('Before the next lesson, find a wall near you that gets direct sun in the afternoon.'),
      ],
      release: { rule: 'immediately' },
      completion: 'learner-marks-complete',
      _status: 'published',
    },
    user: nora,
    ...trusted,
  })
  await stamp(payload, 'lessons', gettingStarted.id, at('2026-11-30T09:00'), {
    main: true,
    created: true,
  })

  // Finding light has the longest history: two early drafts, the published
  // version, Nora's worksheet swap, then Jules rewording the opening on top.
  const transcript = demoNarration.map((paragraph) => ({ text: paragraph }))
  const findingLightBase = {
    title: 'Finding light',
    slug: 'finding-light',
    course: course.id,
    intro: 'Follow the edge where sunlight meets shade.',
    format: 'video' as const,
    transcript,
  }
  const opening = text('Follow the edge where sunlight meets shade.')
  const findingLight = await payload.create({
    collection: 'lessons',
    data: { ...findingLightBase, blocks: [opening, video], changeNote: 'First draft' },
    draft: true,
    user: nora,
    ...trusted,
  })
  await stamp(payload, 'lessons', findingLight.id, at('2026-11-20T09:15'), {
    main: true,
    created: true,
  })
  await payload.update({
    collection: 'lessons',
    id: findingLight.id,
    data: { blocks: [opening, video, fileBlock(journal)], changeNote: 'Worksheet update' },
    draft: true,
    user: nora,
    ...trusted,
  })
  await stamp(payload, 'lessons', findingLight.id, at('2026-11-24T14:40'), { main: true })
  await payload.update({
    collection: 'lessons',
    id: findingLight.id,
    data: { blocks: [opening, video, fileBlock(journal)], changeNote: '', _status: 'published' },
    user: nora,
    ...trusted,
  })
  await stamp(payload, 'lessons', findingLight.id, at('2026-12-01T10:03'), { main: true })
  await payload.update({
    collection: 'lessons',
    id: findingLight.id,
    data: { blocks: [opening, video, fileBlock(journalV2)], changeNote: 'Worksheet replaced' },
    draft: true,
    user: nora,
    ...trusted,
  })
  await stamp(payload, 'lessons', findingLight.id, at('2026-12-09T16:12'))
  await payload.update({
    collection: 'lessons',
    id: findingLight.id,
    data: {
      blocks: [
        text('Trace the boundary between the lit wall and the steps.'),
        video,
        fileBlock(journalV2),
      ],
      changeNote: 'Reworded the opening',
    },
    draft: true,
    user: jules,
    ...trusted,
  })
  await stamp(payload, 'lessons', findingLight.id, at('2026-12-09T16:20'))

  const readingLight = await payload.create({
    collection: 'quizzes',
    data: {
      title: 'Reading light',
      slug: 'reading-light',
      course: course.id,
      attemptsAllowed: 2,
      passMark: 2,
      showExplanations: true,
      questions: [
        {
          label: 'Light direction',
          prompt: 'Where is the light coming from in this photograph?',
          image: media.lessonStill.id,
          choices: [
            { text: 'From the upper left', correct: true },
            { text: 'From behind the camera' },
            { text: 'From below' },
          ],
          explanation: 'The shadow falls down and to the right, away from the light.',
        },
        {
          label: 'Hard light',
          prompt: 'What suggests a hard light source?',
          image: media.quizPhotograph.id,
          choices: [
            { text: 'A sharply defined shadow', correct: true },
            { text: 'Even brightness' },
            { text: 'Soft transitions' },
          ],
          explanation: 'Hard light creates a sharply defined shadow edge.',
        },
        {
          label: 'Soft light',
          prompt: 'Which scene has the softest light?',
          choices: [
            { text: 'An overcast street', correct: true },
            { text: 'Noon sun on a wall' },
            { text: 'A bare bulb at night' },
          ],
          explanation: 'Cloud cover spreads the light and softens shadow edges.',
        },
      ],
      _status: 'published',
    },
    user: nora,
    ...trusted,
  })
  await stamp(payload, 'quizzes', readingLight.id, at('2026-12-01T10:03'), {
    main: true,
    created: true,
  })

  const workingWithShadow = await payload.create({
    collection: 'lessons',
    data: {
      title: 'Working with shadow',
      slug: 'working-with-shadow',
      course: course.id,
      intro: 'Read the shapes a shadow makes.',
      format: 'reading',
      blocks: [
        text('A shadow is a second subject. Its shape can lead the eye as strongly as the light.'),
        fileBlock(journal),
      ],
      release: { rule: 'after', after: findingLight.id },
      completion: 'learner-marks-complete',
      _status: 'published',
    },
    user: nora,
    ...trusted,
  })
  await stamp(payload, 'lessons', workingWithShadow.id, at('2026-12-01T10:03'), {
    main: true,
    created: true,
  })

  const lightStudyBase = {
    title: 'Light study',
    slug: 'light-study',
    course: course.id,
    prompt: 'Photograph a figure crossing the boundary between light and shadow.',
    requirement: 'One photograph',
    accepts: 'JPG or PNG',
    revisions: 'when-requested' as const,
    dueAt: at('2026-12-11T17:00'),
  }
  const rubric = [
    { id: 'use-of-light', title: 'Use of light', points: 5 },
    { id: 'composition', title: 'Composition', points: 5 },
  ]
  const lightStudy = await payload.create({
    collection: 'assignments',
    data: { ...lightStudyBase, rubric, _status: 'published' },
    user: nora,
    ...trusted,
  })
  await stamp(payload, 'assignments', lightStudy.id, at('2026-12-01T10:03'), {
    main: true,
    created: true,
  })
  await payload.update({
    collection: 'assignments',
    id: lightStudy.id,
    data: { rubric: [...rubric, { id: 'timing', title: 'Timing', points: 5 }] },
    draft: true,
    user: nora,
    ...trusted,
  })
  await stamp(payload, 'assignments', lightStudy.id, at('2026-12-09T11:00'))

  const framingAScene = await payload.create({
    collection: 'lessons',
    data: {
      title: 'Framing a scene',
      slug: 'framing-a-scene',
      course: course.id,
      intro: 'Choose what stays in the frame.',
      format: 'reading',
      blocks: [text('Choose what stays in the frame.')],
      release: { rule: 'after', after: workingWithShadow.id },
    },
    draft: true,
    user: nora,
    ...trusted,
  })
  await stamp(payload, 'lessons', framingAScene.id, at('2026-12-08T11:30'), {
    main: true,
    created: true,
  })

  // The outline: published with module 01, then a second module added in a draft.
  const item = (relationTo: 'lessons' | 'quizzes' | 'assignments', value: number) => ({
    relationTo,
    value,
  })
  const learningToSee = {
    title: 'Learning to see',
    items: [
      item('lessons', gettingStarted.id),
      item('lessons', findingLight.id),
      item('quizzes', readingLight.id),
      item('lessons', workingWithShadow.id),
      item('assignments', lightStudy.id),
    ],
  }
  await payload.update({
    collection: 'courses',
    id: course.id,
    data: { modules: [learningToSee], _status: 'published' },
    user: nora,
    ...trusted,
  })
  await stamp(payload, 'courses', course.id, at('2026-12-01T10:05'), { main: true })
  await payload.update({
    collection: 'courses',
    id: course.id,
    data: {
      modules: [
        learningToSee,
        { title: 'Composition', items: [item('lessons', framingAScene.id)] },
      ],
    },
    draft: true,
    user: nora,
    ...trusted,
  })
  await stamp(payload, 'courses', course.id, at('2026-12-08T11:32'))

  // Everyday Objects: a new course with nothing in it yet.
  const everyday = await payload.create({
    collection: 'courses',
    data: {
      title: 'Everyday Objects',
      slug: 'everyday-objects',
      instructor: nora.id,
      summary: 'Find a photograph in the things you see every day.',
      prerequisite: 'Bring any camera, including a phone.',
      modules: [{ title: 'Untitled module' }],
    },
    draft: true,
    user: nora,
    ...trusted,
  })
  await stamp(payload, 'courses', everyday.id, at('2026-12-06T15:20'), {
    main: true,
    created: true,
  })
  await payload.create({
    collection: 'course-team',
    data: { course: everyday.id, member: nora.id, role: 'instructor' },
    ...trusted,
  })

  // Learners
  for (const learner of [maya, alex, sam]) {
    await payload.create({
      collection: 'enrollments',
      data: { course: course.id, learner: learner.id, status: 'enrolled' },
      ...trusted,
    })
  }
  await setProgress(ctx, alex, {
    completed: [item('lessons', gettingStarted.id)],
    current: { item: item('lessons', findingLight.id), positionSeconds: 40 },
  })
  await setProgress(ctx, sam, {
    completed: [
      item('lessons', gettingStarted.id),
      item('lessons', findingLight.id),
      item('quizzes', readingLight.id),
      item('lessons', workingWithShadow.id),
    ],
    current: { item: item('assignments', lightStudy.id) },
  })

  await payload.create({
    collection: 'quiz-attempts',
    data: {
      quiz: readingLight.id,
      learner: sam.id,
      number: 1,
      answers: [0, 0, 0],
      submittedAt: at('2026-12-08T13:20'),
    },
    ...trusted,
  })
  await payload.create({
    collection: 'quiz-attempts',
    data: {
      quiz: readingLight.id,
      learner: alex.id,
      number: 1,
      answers: [1, 1, 2],
      submittedAt: at('2026-12-08T19:45'),
    },
    ...trusted,
  })

  const marketCorner = await upsertSubmissionFile(
    payload,
    sam,
    'quiz-photograph.jpg',
    'Market corner.jpg',
    'A market corner in hard afternoon light',
  )
  await payload.create({
    collection: 'submissions',
    data: {
      assignment: lightStudy.id,
      learner: sam.id,
      status: 'submitted',
      attempts: [{ number: 1, file: marketCorner.id, submittedAt: at('2026-12-09T16:05') }],
    },
    ...trusted,
  })

  // Announcements
  const welcome = await payload.create({
    collection: 'announcements',
    data: {
      course: course.id,
      subject: 'Welcome to The Photographic Eye',
      message: 'Start with Getting started, then find a wall that gets afternoon sun.',
      audience: 'all-enrolled',
      postedAt: at('2026-12-01T09:00'),
      _status: 'published',
    },
    user: nora,
    ...trusted,
  })
  await stamp(payload, 'announcements', welcome.id, at('2026-12-01T09:00'), {
    main: true,
    created: true,
  })
  const lightStudyOpen = await payload.create({
    collection: 'announcements',
    data: {
      course: course.id,
      subject: 'Light study is open',
      message:
        'Light study is now open. Submit one photograph by Friday at 5:00 PM. Open the assignment to read the rubric.',
      linkedAssignment: lightStudy.id,
    },
    draft: true,
    user: nora,
    ...trusted,
  })
  await stamp(payload, 'announcements', lightStudyOpen.id, at('2026-12-07T15:10'), {
    main: true,
    created: true,
  })

  await applyMoment(payload, moment)
}

// Maya's journey

type ItemRef = { relationTo: 'lessons' | 'quizzes' | 'assignments'; value: number }

async function setProgress(
  { payload }: Ctx,
  learner: User,
  progress: {
    completed: ItemRef[]
    current?: { item: ItemRef; positionSeconds?: number }
    completedAt?: string
  },
) {
  const course = await findOne(payload, 'courses', { slug: { equals: 'photographic-eye' } })
  const enrollment = await findOne(payload, 'enrollments', {
    course: { equals: course.id },
    learner: { equals: learner.id },
  })
  await payload.update({
    collection: 'enrollments',
    id: enrollment.id,
    data: {
      completed: progress.completed,
      current: {
        item: progress.current?.item ?? null,
        positionSeconds: progress.current?.positionSeconds ?? null,
      },
      completedAt: progress.completedAt ?? null,
    },
    ...trusted,
  })
}

async function demoUsers(payload: Payload) {
  const users = {} as Record<DemoPerson, User>
  for (const [key, person] of Object.entries(demoPeople) as [DemoPerson, { email: string }][]) {
    const user = await findOne(payload, 'users', { email: { equals: person.email } })
    if (!user) throw new Error('The demo has not been seeded. Run `pnpm seed`.')
    users[key] = user as User
  }
  return users
}

async function demoItems(payload: Payload) {
  const course = await findOne(payload, 'courses', { slug: { equals: 'photographic-eye' } })
  if (!course) throw new Error('The demo has not been seeded. Run `pnpm seed`.')
  const inCourse = (slug: string) => ({ course: { equals: course.id }, slug: { equals: slug } })
  const find = async (collection: 'lessons' | 'quizzes' | 'assignments', slug: string) => {
    const doc = await findOne(payload, collection, inCourse(slug))
    if (!doc) throw new Error(`Demo ${slug} is missing. Run \`pnpm seed\`.`)
    return { relationTo: collection, value: doc.id } satisfies ItemRef
  }
  return {
    course,
    gettingStarted: await find('lessons', 'getting-started'),
    findingLight: await find('lessons', 'finding-light'),
    readingLight: await find('quizzes', 'reading-light'),
    workingWithShadow: await find('lessons', 'working-with-shadow'),
    lightStudy: await find('assignments', 'light-study'),
  }
}

/**
 * Puts Maya (and what depends on her) at a moment: her progress, her quiz
 * attempt, her Light study, Alex's extension, and whether Working with shadow
 * has been archived. Everything else stays as seeded.
 */
export async function applyMoment(payload: Payload, moment: Moment) {
  const users = await demoUsers(payload)
  const { maya, nora, alex } = users
  const ctx: Ctx = { payload, users }
  const items = await demoItems(payload)
  shiftStoryFrom(items.course.createdAt)
  const work = mayaWork()
  const done = (...refs: ItemRef[]) => refs

  // Progress
  const throughShadow = done(
    items.gettingStarted,
    items.findingLight,
    items.readingLight,
    items.workingWithShadow,
  )
  const progress = {
    enrolled: { completed: [], current: { item: items.gettingStarted } },
    watching: {
      completed: done(items.gettingStarted),
      current: { item: items.findingLight, positionSeconds: 102 },
    },
    quiz: {
      completed: done(items.gettingStarted, items.findingLight),
      current: { item: items.readingLight },
    },
    'quiz-done': {
      completed: done(items.gettingStarted, items.findingLight, items.readingLight),
      current: { item: items.workingWithShadow },
    },
    drafting: { completed: throughShadow, current: { item: items.lightStudy } },
    submitted: { completed: throughShadow, current: { item: items.lightStudy } },
    'revision-requested': { completed: throughShadow, current: { item: items.lightStudy } },
    resubmitted: { completed: throughShadow, current: { item: items.lightStudy } },
    graded: { completed: [...throughShadow, items.lightStudy], completedAt: work.gradedAt },
    'lesson-archived': {
      completed: [...throughShadow, items.lightStudy],
      completedAt: work.gradedAt,
    },
  } satisfies Record<Moment, Parameters<typeof setProgress>[2]>
  await setProgress(ctx, maya, progress[moment])

  // Quiz
  await payload.delete({
    collection: 'quiz-attempts',
    where: { quiz: { equals: items.readingLight.value }, learner: { equals: maya.id } },
    ...trusted,
  })
  if (atOrAfter(moment, 'quiz')) {
    const finished = atOrAfter(moment, 'quiz-done')
    await payload.create({
      collection: 'quiz-attempts',
      data: {
        quiz: items.readingLight.value,
        learner: maya.id,
        number: 1,
        answers: finished ? [0, 0, 0] : [0, 0, null],
        submittedAt: finished ? at('2026-12-09T18:02') : null,
      },
      ...trusted,
    })
  }

  // Light study
  const assignment = items.lightStudy.value
  await payload.delete({
    collection: 'submissions',
    where: { assignment: { equals: assignment }, learner: { in: [maya.id, alex.id] } },
    ...trusted,
  })
  if (atOrAfter(moment, 'drafting')) {
    const first = await upsertSubmissionFile(
      payload,
      maya,
      'first-submission.jpg',
      'Afternoon steps.jpg',
      'A pedestrian climbing ochre steps, half in shadow',
    )
    const revised = await upsertSubmissionFile(
      payload,
      maya,
      'revised-submission.jpg',
      'Afternoon steps v2.jpg',
      'A pedestrian standing inside a wedge of sunlight beside ochre steps',
    )
    const firstAttempt = { number: 1, file: first.id, note: work.note, submittedAt: work.firstAt }
    const revisionRequest = {
      reviewer: nora.id,
      at: work.revisionRequestAt,
      outcome: 'revision-requested' as const,
      scores: [],
      feedback: work.revisionRequest,
    }
    const secondAttempt = { number: 2, file: revised.id, submittedAt: work.secondAt }
    const grade = {
      reviewer: nora.id,
      at: work.gradedAt,
      outcome: 'graded' as const,
      scores: [
        { criterion: 'use-of-light', score: 4 },
        { criterion: 'composition', score: 5 },
      ],
      feedback: work.grade,
    }

    const byMoment: Partial<Record<Moment, object>> = {
      drafting: {
        status: 'draft',
        draft: { file: first.id, note: work.note, savedAt: at('2026-12-10T08:52') },
      },
      submitted: { status: 'submitted', attempts: [firstAttempt] },
      'revision-requested': {
        status: 'revision-requested',
        attempts: [{ ...firstAttempt, review: revisionRequest }],
        draft: { file: revised.id, savedAt: at('2026-12-10T15:31') },
      },
      resubmitted: {
        status: 'resubmitted',
        attempts: [{ ...firstAttempt, review: revisionRequest }, secondAttempt],
      },
    }
    const data = byMoment[moment] ?? {
      status: 'graded',
      attempts: [
        { ...firstAttempt, review: revisionRequest },
        { ...secondAttempt, review: grade },
      ],
    }
    await payload.create({
      collection: 'submissions',
      data: { assignment, learner: maya.id, ...data } as never,
      ...trusted,
    })
  }

  // Nora grants Alex's extension after reviewing Maya's first submission (screen 28).
  if (atOrAfter(moment, 'revision-requested')) {
    await payload.create({
      collection: 'submissions',
      data: {
        assignment,
        learner: alex.id,
        status: 'not-started',
        extension: {
          until: at('2026-12-14T17:00'),
          reason: 'Additional time for the photo shoot.',
          grantedBy: nora.id,
        },
      },
      ...trusted,
    })
  }

  // Working with shadow is archived at the very end.
  const archived = atOrAfter(moment, 'lesson-archived')
  const shadow = await payload.findByID({
    collection: 'lessons',
    id: items.workingWithShadow.value,
    depth: 0,
    ...trusted,
  })
  if (Boolean(shadow.archived) !== archived) {
    await payload.update({
      collection: 'lessons',
      id: shadow.id,
      data: { archived, changeNote: archived ? 'Archived' : 'Restored' },
      user: nora,
      ...trusted,
    })
  }
}
