import type { Where } from 'payload'
import { cache } from 'react'

import type {
  Announcement as AnnouncementDoc,
  Assignment as AssignmentDoc,
  Course as CourseDoc,
  Document as DocumentDoc,
  Enrollment as EnrollmentDoc,
  Lesson as LessonDoc,
  Media,
  Quiz as QuizDoc,
  QuizAttempt as QuizAttemptDoc,
  Submission as SubmissionDoc,
  SubmissionFile as SubmissionFileDoc,
  User,
  Video as VideoDoc,
} from '@/payload-types'

import { appOrigin } from '@/lib/app-url'
import { videoPath } from '@/media/keys'

import { dbId, isDbId, lms, refId } from './payload'
import type {
  Announcement,
  Assignment,
  AssignmentVersion,
  Course,
  EditConflict,
  Enrollment,
  FileAsset,
  GradeEvent,
  ImageAsset,
  ItemKind,
  LearnerProgress,
  Lesson,
  LessonBlock,
  LessonRevision,
  OutlineItem,
  Permission,
  Person,
  Quiz,
  VideoAsset,
  QuizAttempt,
  Review,
  Submission,
  SubmissionFile,
  SubmissionStatus,
  TeamMember,
  TeamRole,
} from './types'

/**
 * Read model for the screens, built on Payload's Local API.
 *
 * These reads are trusted: they skip Payload's access control, so the page or
 * action that calls them decides who may see what (see `./viewer`). Each read
 * is memoized for the length of one request.
 *
 * Content has two views. `authoring` is what instructors work on: the latest
 * save, drafts included. `learning` is what learners see: published versions
 * only, with nothing from an unpublished draft.
 */

export type View = 'authoring' | 'learning'

const trusted = { overrideAccess: true } as const

// Mapping

/** Payload's file URLs are absolute; on this app's origin, keep only the path for `next/image`. */
function localUrl(url: string | null | undefined) {
  if (!url) return ''
  return url.startsWith(appOrigin()) ? url.slice(appOrigin().length) || '/' : url
}

function image(value: Media | number | null | undefined): ImageAsset | undefined {
  if (!value || typeof value !== 'object' || !value.url) return undefined
  return {
    src: localUrl(value.url),
    alt: value.alt,
    width: value.width ?? 0,
    height: value.height ?? 0,
  }
}

export function toPerson(user: User): Person {
  const name = user.name?.trim() || user.email
  const words = name.split(/\s+/)
  const initials = (
    words.length > 1 ? `${words[0][0]}${words[words.length - 1][0]}` : name.slice(0, 2)
  ).toUpperCase()
  return { id: String(user.id), name, firstName: words[0], initials }
}

function toFile(doc: DocumentDoc): FileAsset {
  return {
    id: String(doc.id),
    name: doc.filename ?? 'Untitled file',
    url: localUrl(doc.url),
    pages: doc.pages ?? undefined,
    preview: image(doc.preview),
  }
}

function toSubmissionFile(
  value: SubmissionFileDoc | number | null | undefined,
): SubmissionFile | undefined {
  if (!value || typeof value !== 'object') return undefined
  return {
    id: String(value.id),
    name: value.filename ?? 'Untitled file',
    image: {
      src: localUrl(value.url),
      alt: value.alt || value.filename || 'Submitted work',
      width: value.width ?? 0,
      height: value.height ?? 0,
    },
  }
}

/** A video as screens show it. Its files load from `/video/<id>/…`. */
export function toVideo(doc: VideoDoc): VideoAsset {
  const output = doc.output ?? {}
  const course = doc.course
  const courseSlug = typeof course === 'object' && course ? course.slug : ''
  const frame = output.poster
    ? {
        src: videoPath(output.poster),
        alt: doc.title,
        width: output.width ?? 1280,
        height: output.height ?? 720,
      }
    : undefined
  return {
    id: String(doc.id),
    title: doc.title,
    courseSlug,
    status: doc.status,
    durationSeconds: output.durationSeconds ?? 0,
    poster: image(doc.poster) ?? frame,
    src: doc.status === 'ready' && output.hls ? videoPath(output.hls) : undefined,
    captions: output.captions ? videoPath(output.captions) : undefined,
    captionsStatus: doc.captions?.status ?? 'pending',
    transcript: output.transcript ? output.transcript.split(/\n{2,}/).filter(Boolean) : undefined,
    error: doc.encode?.error || doc.captions?.error || undefined,
  }
}

/** A video by id, with the course it belongs to. */
export async function findVideo(id: string): Promise<VideoAsset | undefined> {
  if (!isDbId(id)) return undefined
  const payload = await lms()
  try {
    const doc = await payload.findByID({ collection: 'videos', id: dbId(id), depth: 1, ...trusted })
    return toVideo(doc)
  } catch {
    return undefined
  }
}

function toBlocks(blocks: LessonDoc['blocks']): LessonBlock[] {
  return (blocks ?? []).flatMap((block): LessonBlock[] => {
    const id = block.id ?? ''
    switch (block.blockType) {
      case 'text':
        return [{ type: 'text', id, text: block.body }]
      case 'video': {
        if (!block.video || typeof block.video !== 'object') return []
        const video = toVideo(block.video)
        return [
          {
            type: 'video',
            id,
            video,
            poster: video.poster,
            durationSeconds: video.durationSeconds,
          },
        ]
      }
      case 'file': {
        const fileId = refId(block.document)
        return fileId ? [{ type: 'file', id, fileId }] : []
      }
    }
  })
}

function firstText(blocks: LessonDoc['blocks']) {
  const block = blocks?.find((candidate) => candidate.blockType === 'text')
  return block?.blockType === 'text' ? block.body : ''
}

function updatedById(doc: { updatedBy?: { value: number | User } | null }) {
  return refId(doc.updatedBy?.value)
}

const kindOf = {
  lessons: 'lesson',
  quizzes: 'quiz',
  assignments: 'assignment',
} as const satisfies Record<string, ItemKind>

export type OutlineCollection = keyof typeof kindOf

export const collectionOf: Record<ItemKind, OutlineCollection> = {
  lesson: 'lessons',
  quiz: 'quizzes',
  assignment: 'assignments',
}

// People

const findUser = cache(async (id: string) => {
  if (!isDbId(id)) return undefined
  const payload = await lms()
  const user = await payload.findByID({
    collection: 'users',
    id: dbId(id),
    depth: 0,
    disableErrors: true,
    ...trusted,
  })
  return user ?? undefined
})

export async function findPerson(id: string | undefined): Promise<Person | undefined> {
  if (!id) return undefined
  const user = await findUser(id)
  return user ? toPerson(user) : undefined
}

export async function getPerson(id: string): Promise<Person> {
  return (await findPerson(id)) ?? notFound(`person ${id}`)
}

// Courses and outline

type ContentDoc = LessonDoc | QuizDoc | AssignmentDoc

type Content = {
  /** Main documents: the published version, or the only version of a never-published doc. */
  main: Map<string, ContentDoc>
  /** Latest saves, drafts included. */
  latest: Map<string, ContentDoc>
}

const key = (collection: OutlineCollection, id: string | number) => `${collection}:${id}`

/** Every lesson, quiz and assignment in these courses (comma-separated ids), both views. */
const loadContent = cache(async (courseIds: string): Promise<Content> => {
  const content: Content = { main: new Map(), latest: new Map() }
  const ids = courseIds.split(',').filter(Boolean).map(Number)
  if (ids.length === 0) return content
  const payload = await lms()
  const where: Where = { course: { in: ids } }
  const collections = Object.keys(kindOf) as OutlineCollection[]
  const results = await Promise.all(
    collections.flatMap((collection) => [
      payload.find({ collection, where, depth: 0, limit: 0, pagination: false, ...trusted }),
      payload.find({
        collection,
        where,
        depth: 0,
        limit: 0,
        pagination: false,
        draft: true,
        ...trusted,
      }),
    ]),
  )
  collections.forEach((collection, index) => {
    for (const doc of results[index * 2].docs) content.main.set(key(collection, doc.id), doc)
    for (const doc of results[index * 2 + 1].docs) content.latest.set(key(collection, doc.id), doc)
  })
  return content
})

function itemFor(
  collection: OutlineCollection,
  id: string,
  content: Content,
  view: View,
): OutlineItem | undefined {
  const main = content.main.get(key(collection, id))
  const latest = content.latest.get(key(collection, id)) ?? main
  if (!main || !latest) return undefined
  const published = main._status === 'published'
  const shown = view === 'learning' && published ? main : latest
  const lesson = collection === 'lessons' ? (shown as LessonDoc) : undefined
  const archived = collection === 'lessons' && Boolean((main as LessonDoc).archived)
  const afterId = lesson?.release?.rule === 'after' ? refId(lesson.release.after) : undefined

  return {
    id,
    slug: shown.slug,
    title: shown.title,
    kind: kindOf[collection],
    format: lesson?.format,
    state: archived ? 'archived' : published ? 'published' : 'draft',
    hasDraft: published && latest._status === 'draft' ? true : undefined,
    releaseAfter: afterId ? content.main.get(key('lessons', afterId))?.slug : undefined,
  }
}

function modulesFor(doc: CourseDoc, content: Content, view: View): Course['modules'] {
  return (doc.modules ?? []).map((module, index) => ({
    id: module.id ?? String(index),
    number: String(index + 1).padStart(2, '0'),
    title: module.title,
    items: (module.items ?? []).flatMap((item) => {
      const id = refId(item.value)
      const outlineItem = id ? itemFor(item.relationTo, id, content, view) : undefined
      return outlineItem ? [outlineItem] : []
    }),
  }))
}

/** Items that sit somewhere else in the draft outline than in the published one. */
function outlineMoves(published: CourseDoc, draft: CourseDoc) {
  const positions = (doc: CourseDoc) =>
    new Map(
      (doc.modules ?? []).flatMap((module, moduleIndex) =>
        (module.items ?? []).map(
          (item, index) =>
            [key(item.relationTo, refId(item.value) ?? ''), `${moduleIndex}.${index}`] as const,
        ),
      ),
    )
  const before = positions(published)
  const after = positions(draft)
  let moves = 0
  for (const [item, position] of after) if (before.get(item) !== position) moves++
  for (const item of before.keys()) if (!after.has(item)) moves++
  return moves
}

function buildCourse(main: CourseDoc, latest: CourseDoc, content: Content, view: View): Course {
  const published = main._status === 'published'
  const shown = view === 'learning' && published ? main : latest
  const lessons = [...content.latest.entries()]
    .filter(([itemKey]) => itemKey.startsWith('lessons:'))
    .map(([, doc]) => doc)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

  return {
    id: String(main.id),
    slug: shown.slug,
    title: shown.title,
    instructorId: refId(shown.instructor) ?? '',
    summary: shown.summary ?? '',
    outcomes: (shown.outcomes ?? []).map((outcome) => outcome.text),
    prerequisite: shown.prerequisite ?? '',
    cover: image(shown.cover),
    state: published ? 'published' : 'draft',
    hasDraft: published && latest._status === 'draft' ? true : undefined,
    updatedAt: latest.updatedAt,
    lastEditedLesson: lessons[0]?.slug,
    pendingOutlineMoves: published && latest._status === 'draft' ? outlineMoves(main, latest) : 0,
    modules: modulesFor(shown, content, view),
  }
}

function contentOf(content: Content, courseId: number): Content {
  const belongs = (doc: ContentDoc) => refId(doc.course) === String(courseId)
  return {
    main: new Map([...content.main].filter(([, doc]) => belongs(doc))),
    latest: new Map([...content.latest].filter(([, doc]) => belongs(doc))),
  }
}

const loadCourses = cache(async (view: View, slug?: string): Promise<Course[]> => {
  const payload = await lms()
  const where: Where | undefined = slug ? { slug: { equals: slug } } : undefined
  const common = { where, depth: 1, limit: 0, pagination: false, sort: 'title', ...trusted }
  const [mains, latests] = await Promise.all([
    payload.find({ collection: 'courses', ...common }),
    payload.find({ collection: 'courses', ...common, draft: true }),
  ])
  const mainById = new Map(mains.docs.map((doc) => [doc.id, doc]))
  // A draft can rename a course, so match on either version's slug.
  const ids = new Set([...mains.docs, ...latests.docs].map((doc) => doc.id))
  const missing = [...ids].filter((id) => !mainById.has(id))
  for (const id of missing) {
    mainById.set(id, await payload.findByID({ collection: 'courses', id, depth: 1, ...trusted }))
  }
  const latestById = new Map(latests.docs.map((doc) => [doc.id, doc]))
  for (const id of ids) {
    if (!latestById.has(id)) {
      latestById.set(
        id,
        await payload.findByID({ collection: 'courses', id, depth: 1, draft: true, ...trusted }),
      )
    }
  }

  let docs = [...ids].map((id) => ({
    main: mainById.get(id) as CourseDoc,
    latest: latestById.get(id) as CourseDoc,
  }))
  if (view === 'learning') {
    docs = docs.filter(({ main }) => main._status === 'published' && (!slug || main.slug === slug))
  }

  const content = await loadContent(docs.map(({ main }) => main.id).join(','))
  return docs
    .map(({ main, latest }) => buildCourse(main, latest, contentOf(content, main.id), view))
    .sort((a, b) => a.title.localeCompare(b.title))
})

/** Every course: drafts included for instructors, published only for learners. */
export async function listCourses({ view = 'authoring' }: { view?: View } = {}): Promise<Course[]> {
  return loadCourses(view)
}

export async function findCourse(
  slug: string,
  { view = 'authoring' }: { view?: View } = {},
): Promise<Course | undefined> {
  return (await loadCourses(view, slug))[0]
}

export async function getCourse(slug: string, options: { view?: View } = {}): Promise<Course> {
  return (await findCourse(slug, options)) ?? notFound(`course ${slug}`)
}

export type PlacedItem = OutlineItem & { moduleTitle: string; moduleNumber: string }

/** Every item in outline order, archived ones included. */
export function outlineItems(course: Course): PlacedItem[] {
  return course.modules.flatMap((module) =>
    module.items.map((item) => ({
      ...item,
      moduleTitle: module.title,
      moduleNumber: module.number,
    })),
  )
}

/** What learners can see: published items in order. */
export function learnerItems(course: Course): PlacedItem[] {
  return outlineItems(course).filter((item) => item.state === 'published')
}

export function findOutlineItem(course: Course, slug: string) {
  return outlineItems(course).find((item) => item.slug === slug)
}

/** Count of published items with unpublished edits, plus never-published drafts. */
export function draftCount(course: Course) {
  return outlineItems(course).filter((item) => item.hasDraft || item.state === 'draft').length
}

// Content items

/** A course's id from its slug (published or draft). */
export const courseIdFor = cache(async (courseSlug: string) => {
  const payload = await lms()
  const where: Where = { slug: { equals: courseSlug } }
  const [main, latest] = await Promise.all([
    payload.find({ collection: 'courses', where, depth: 0, limit: 1, ...trusted }),
    payload.find({ collection: 'courses', where, depth: 0, limit: 1, draft: true, ...trusted }),
  ])
  return (main.docs[0] ?? latest.docs[0])?.id
})

/** The published (or only) document and the latest save of a course's item, by slug. */
async function loadItem<C extends OutlineCollection>(
  collection: C,
  courseSlug: string,
  slug: string,
  depth: number,
) {
  const courseId = await courseIdFor(courseSlug)
  if (courseId === undefined) return undefined
  const payload = await lms()
  const where: Where = { course: { equals: courseId }, slug: { equals: slug } }
  const found =
    (await payload.find({ collection, where, depth: 0, limit: 1, ...trusted })).docs[0] ??
    // Renamed in a draft: find it by the draft's slug.
    (await payload.find({ collection, where, depth: 0, limit: 1, draft: true, ...trusted })).docs[0]
  if (!found) return undefined
  const [main, latest] = await Promise.all([
    payload.findByID({ collection, id: found.id, depth, ...trusted }),
    payload.findByID({ collection, id: found.id, depth, draft: true, ...trusted }),
  ])
  return {
    main,
    latest,
    published: main._status === 'published',
    hasDraft: main._status === 'published' && latest._status === 'draft',
  }
}

// Lessons

// Depth 2 reaches a video block's video and its poster.
const loadLesson = cache((courseSlug: string, slug: string) =>
  loadItem('lessons', courseSlug, slug, 2),
)

export async function findLesson(
  courseSlug: string,
  slug: string,
  { view = 'authoring' }: { view?: View } = {},
): Promise<Lesson | undefined> {
  const loaded = await loadLesson(courseSlug, slug)
  if (!loaded) return undefined
  const { main, latest, published, hasDraft } = loaded
  if (view === 'learning' && !published) return undefined
  const shown = view === 'learning' ? main : latest
  const after = shown.release?.rule === 'after' ? shown.release.after : undefined

  return {
    id: String(main.id),
    slug: shown.slug,
    courseSlug,
    title: shown.title,
    intro: shown.intro ?? '',
    format: shown.format,
    published: published
      ? { blocks: toBlocks(main.blocks), publishedAt: main.updatedAt }
      : undefined,
    draft:
      view === 'authoring' && (hasDraft || !published)
        ? { blocks: toBlocks(latest.blocks), savedAt: latest.updatedAt }
        : undefined,
    release:
      after && typeof after === 'object'
        ? { type: 'after', lessonSlug: after.slug }
        : { type: 'immediately' },
    completion: shown.completion,
    transcript: shown.transcript?.map((paragraph) => paragraph.text),
    archived: main.archived ?? false,
  }
}

export async function getLesson(courseSlug: string, slug: string, options: { view?: View } = {}) {
  return (await findLesson(courseSlug, slug, options)) ?? notFound(`lesson ${slug}`)
}

/** Versions of a lesson, newest first, labelled for the history screen. */
export async function lessonHistory(
  courseSlug: string,
  lessonSlug: string,
): Promise<LessonRevision[]> {
  const loaded = await loadLesson(courseSlug, lessonSlug)
  if (!loaded) return []
  const payload = await lms()
  const versions = await payload.findVersions({
    collection: 'lessons',
    where: { parent: { equals: loaded.main.id } },
    sort: '-updatedAt',
    depth: 1,
    limit: 50,
    ...trusted,
  })
  let seenPublished = false
  return versions.docs.map((version) => {
    const doc = version.version as LessonDoc
    let kind: LessonRevision['kind'] = 'earlier'
    if (doc._status === 'published' && !seenPublished) {
      kind = 'published'
      seenPublished = true
    } else if (doc._status === 'draft' && !seenPublished && version.latest) {
      kind = 'draft'
    }
    const fallback =
      kind === 'published' ? 'Published version' : kind === 'draft' ? 'Draft' : 'Earlier version'
    const file = doc.blocks?.find((block) => block.blockType === 'file')
    return {
      id: String(version.id),
      lessonSlug,
      label:
        kind === 'draft' && doc.changeNote
          ? `Draft · ${doc.changeNote}`
          : doc.changeNote || fallback,
      authorId: updatedById(doc),
      at: version.updatedAt,
      kind,
      fileId: file?.blockType === 'file' ? refId(file.document) : undefined,
      blocks: toBlocks(doc.blocks),
      intro: doc.intro ?? '',
    }
  })
}

/**
 * Someone else saved this lesson straight after you, with different text: the
 * last two saves since it was published are by different people and disagree.
 */
export async function getEditConflict(
  courseSlug: string,
  lessonSlug: string,
  viewerId: string,
): Promise<EditConflict | undefined> {
  const loaded = await loadLesson(courseSlug, lessonSlug)
  if (!loaded) return undefined
  const payload = await lms()
  const versions = await payload.findVersions({
    collection: 'lessons',
    where: { parent: { equals: loaded.main.id } },
    sort: '-updatedAt',
    depth: 0,
    limit: 2,
    ...trusted,
  })
  const [theirs, yours] = versions.docs
  if (!theirs || !yours) return undefined
  const theirDoc = theirs.version as LessonDoc
  const yourDoc = yours.version as LessonDoc
  const otherAuthorId = updatedById(theirDoc)
  if (theirDoc._status !== 'draft' || yourDoc._status !== 'draft') return undefined
  if (!otherAuthorId || otherAuthorId === viewerId || updatedById(yourDoc) !== viewerId) {
    return undefined
  }
  if (firstText(theirDoc.blocks) === firstText(yourDoc.blocks)) return undefined
  return {
    lessonSlug,
    otherAuthorId,
    yours: firstText(yourDoc.blocks),
    theirs: firstText(theirDoc.blocks),
    yourVersionId: String(yours.id),
    theirVersionId: String(theirs.id),
  }
}

// Files

const loadFile = cache(async (id: string) => {
  if (!isDbId(id)) return undefined
  const payload = await lms()
  const doc = await payload.findByID({
    collection: 'documents',
    id: dbId(id),
    depth: 1,
    disableErrors: true,
    ...trusted,
  })
  return doc ? toFile(doc) : undefined
})

export async function findFile(id: string) {
  return loadFile(id)
}

export async function getFile(id: string) {
  return (await loadFile(id)) ?? notFound(`file ${id}`)
}

/** Lessons whose published or draft content uses a file. */
export async function lessonsUsingFile(fileId: string): Promise<Lesson[]> {
  const payload = await lms()
  const common = { depth: 1, limit: 0, pagination: false, ...trusted } as const
  const [main, latest] = await Promise.all([
    payload.find({ collection: 'lessons', ...common }),
    payload.find({ collection: 'lessons', ...common, draft: true }),
  ])
  const uses = (doc: LessonDoc) =>
    (doc.blocks ?? []).some(
      (block) => block.blockType === 'file' && refId(block.document) === fileId,
    )
  const ids = new Set([...main.docs, ...latest.docs].filter(uses).map((doc) => doc.id))
  const lessons = await Promise.all(
    main.docs
      .filter((doc) => ids.has(doc.id) && typeof doc.course === 'object')
      .map((doc) => findLesson((doc.course as CourseDoc).slug, doc.slug)),
  )
  return lessons.filter((lesson): lesson is Lesson => Boolean(lesson))
}

// Assignments

const loadAssignment = cache((courseSlug: string, slug: string) =>
  loadItem('assignments', courseSlug, slug, 0),
)

function criteriaOf(doc: AssignmentDoc) {
  return (doc.rubric ?? []).map((criterion, index) => ({
    id: criterion.id ?? String(index),
    title: criterion.title,
    points: criterion.points,
  }))
}

export async function findAssignment(
  courseSlug: string,
  slug: string,
  { view = 'authoring' }: { view?: View } = {},
): Promise<Assignment | undefined> {
  const loaded = await loadAssignment(courseSlug, slug)
  if (!loaded) return undefined
  const { main, latest, published, hasDraft } = loaded
  if (view === 'learning' && !published) return undefined
  const shown = view === 'learning' ? main : latest

  const payload = await lms()
  const { totalDocs: publishedCount } = await payload.countVersions({
    collection: 'assignments',
    where: { parent: { equals: main.id }, 'version._status': { equals: 'published' } },
    ...trusted,
  })
  const versions: AssignmentVersion[] = []
  if (published) {
    versions.push({ number: publishedCount, state: 'published', criteria: criteriaOf(main) })
  }
  if (view === 'authoring' && (hasDraft || !published)) {
    versions.push({ number: publishedCount + 1, state: 'draft', criteria: criteriaOf(latest) })
  }

  return {
    id: String(main.id),
    slug: shown.slug,
    courseSlug,
    title: shown.title,
    prompt: shown.prompt,
    requirement: shown.requirement ?? '',
    accepts: shown.accepts ?? '',
    revisions: shown.revisions,
    dueAt: shown.dueAt ?? undefined,
    versions,
  }
}

export async function getAssignment(
  courseSlug: string,
  slug: string,
  options: { view?: View } = {},
) {
  return (await findAssignment(courseSlug, slug, options)) ?? notFound(`assignment ${slug}`)
}

/** The rubric learners are graded against. */
export function currentRubric(assignment: Assignment): AssignmentVersion {
  const published = assignment.versions.filter((version) => version.state === 'published')
  return (
    published[published.length - 1] ??
    assignment.versions[0] ?? { number: 1, state: 'draft', criteria: [] }
  )
}

export function rubricTotal(criteria: { points: number }[]) {
  return criteria.reduce((sum, criterion) => sum + criterion.points, 0)
}

// Quizzes

const loadQuiz = cache((courseSlug: string, slug: string) =>
  loadItem('quizzes', courseSlug, slug, 1),
)

export async function findQuiz(
  courseSlug: string,
  slug: string,
  { view = 'authoring' }: { view?: View } = {},
): Promise<Quiz | undefined> {
  const loaded = await loadQuiz(courseSlug, slug)
  if (!loaded) return undefined
  if (view === 'learning' && !loaded.published) return undefined
  const shown = view === 'learning' ? loaded.main : loaded.latest
  return {
    id: String(loaded.main.id),
    slug: shown.slug,
    courseSlug,
    title: shown.title,
    attemptsAllowed: shown.attemptsAllowed,
    passMark: shown.passMark,
    showExplanations: shown.showExplanations ?? true,
    questions: (shown.questions ?? []).map((question, index) => ({
      id: question.id ?? String(index),
      label: question.label,
      prompt: question.prompt,
      image: image(question.image),
      choices: (question.choices ?? []).map((choice) => choice.text),
      correct: Math.max(
        0,
        (question.choices ?? []).findIndex((choice) => choice.correct),
      ),
      explanation: question.explanation ?? '',
    })),
  }
}

export async function getQuiz(courseSlug: string, slug: string, options: { view?: View } = {}) {
  return (await findQuiz(courseSlug, slug, options)) ?? notFound(`quiz ${slug}`)
}

function toQuizAttempt(doc: QuizAttemptDoc, quizSlug: string): QuizAttempt {
  return {
    id: String(doc.id),
    quizSlug,
    learnerId: refId(doc.learner) ?? '',
    number: doc.number,
    answers: Array.isArray(doc.answers) ? (doc.answers as (number | null)[]) : [],
    submittedAt: doc.submittedAt ?? undefined,
  }
}

/** A learner's attempts at a quiz, oldest first. The last may still be in progress. */
export async function listQuizAttempts(
  quiz: Pick<Quiz, 'id' | 'slug'>,
  learnerId: string,
): Promise<QuizAttempt[]> {
  if (!isDbId(learnerId)) return []
  const payload = await lms()
  const attempts = await payload.find({
    collection: 'quiz-attempts',
    where: { quiz: { equals: dbId(quiz.id) }, learner: { equals: dbId(learnerId) } },
    sort: 'number',
    depth: 0,
    limit: 0,
    pagination: false,
    ...trusted,
  })
  return attempts.docs.map((doc) => toQuizAttempt(doc, quiz.slug))
}

export function quizScore(quiz: Quiz, attempt: QuizAttempt) {
  const correct = quiz.questions.filter(
    (question, index) => attempt.answers[index] === question.correct,
  ).length
  return { correct, total: quiz.questions.length, passed: correct >= quiz.passMark }
}

// Learners

function toEnrollment(doc: EnrollmentDoc, courseSlug: string): Enrollment {
  return {
    id: String(doc.id),
    learnerId: refId(doc.learner),
    email: doc.email ?? undefined,
    courseSlug,
    status: doc.status,
  }
}

const loadEnrollments = cache(async (courseSlug: string) => {
  const courseId = await courseIdFor(courseSlug)
  if (courseId === undefined) return []
  const payload = await lms()
  const result = await payload.find({
    collection: 'enrollments',
    where: { course: { equals: courseId } },
    depth: 1,
    limit: 0,
    pagination: false,
    sort: 'createdAt',
    ...trusted,
  })
  return result.docs
})

/** Everyone enrolled in or invited to a course. `person` is empty for invitations by email. */
export async function listRoster(courseSlug: string) {
  const docs = await loadEnrollments(courseSlug)
  return docs.map((doc) => ({
    ...toEnrollment(doc, courseSlug),
    person: doc.learner && typeof doc.learner === 'object' ? toPerson(doc.learner) : undefined,
    email:
      (doc.learner && typeof doc.learner === 'object' ? doc.learner.email : undefined) ??
      doc.email ??
      undefined,
  }))
}

/** A person's enrollments and invitations, across courses. */
export async function listEnrollmentsFor(learnerId: string): Promise<Enrollment[]> {
  if (!isDbId(learnerId)) return []
  const payload = await lms()
  const result = await payload.find({
    collection: 'enrollments',
    where: { learner: { equals: dbId(learnerId) } },
    depth: 1,
    limit: 0,
    pagination: false,
    ...trusted,
  })
  return result.docs.flatMap((doc) =>
    typeof doc.course === 'object' ? [toEnrollment(doc, doc.course.slug)] : [],
  )
}

type ItemRef = { relationTo: OutlineCollection; value: number | { slug: string } }

function itemSlug(value: ItemRef | null | undefined) {
  return value && typeof value.value === 'object' ? value.value.slug : undefined
}

export async function getProgress(learnerId: string, courseSlug: string): Promise<LearnerProgress> {
  const doc = (await loadEnrollments(courseSlug)).find(
    (enrollment) => refId(enrollment.learner) === learnerId,
  )
  const current = itemSlug(doc?.current?.item)
  return {
    learnerId,
    courseSlug,
    completed: (doc?.completed ?? []).flatMap((item) => itemSlug(item) ?? []),
    current: current
      ? { slug: current, positionSeconds: doc?.current?.positionSeconds ?? undefined }
      : undefined,
    completedAt: doc?.completedAt ?? undefined,
  }
}

/** Why an item is locked for a learner, or undefined when it is open. */
export function lockReason(course: Course, item: OutlineItem, progress: LearnerProgress) {
  if (item.kind !== 'lesson' || !item.releaseAfter) return undefined
  if (progress.completed.includes(item.releaseAfter)) return undefined
  const title = findOutlineItem(course, item.releaseAfter)?.title ?? item.releaseAfter
  return `Complete ${title} to unlock this lesson.`
}

// Submissions

type ReviewDoc = NonNullable<SubmissionDoc['attempts']>[number]['review']

function toReview(review: ReviewDoc): Review | undefined {
  if (!review?.outcome || !review.at) return undefined
  return {
    reviewerId: refId(review.reviewer) ?? '',
    at: review.at,
    scores: Object.fromEntries((review.scores ?? []).map((row) => [row.criterion, row.score])),
    feedback: review.feedback ?? '',
    outcome: review.outcome,
  }
}

/** The deadline that applies to a learner: their extension, else the assignment's. */
export function effectiveDue(
  assignment: Pick<Assignment, 'dueAt'>,
  submission: Pick<Submission, 'extendedTo'>,
) {
  return submission.extendedTo ?? assignment.dueAt
}

function toSubmission(
  doc: SubmissionDoc | undefined,
  assignment: Assignment,
  learnerId: string,
): Submission {
  const attempts = (doc?.attempts ?? []).flatMap((attempt) => {
    const file = toSubmissionFile(attempt.file)
    if (!file) return []
    return [
      {
        number: attempt.number,
        file,
        note: attempt.note ?? undefined,
        submittedAt: attempt.submittedAt,
        review: toReview(attempt.review),
      },
    ]
  })
  const draftFile = toSubmissionFile(doc?.draft?.file)
  const extendedTo = doc?.extension?.until ?? undefined
  let status: SubmissionStatus = doc?.status ?? 'not-started'
  const due = effectiveDue(assignment, { extendedTo })
  if (status === 'not-started' && due && Date.parse(due) < Date.now()) status = 'missing'

  return {
    id: doc ? String(doc.id) : undefined,
    assignmentId: assignment.id,
    assignmentSlug: assignment.slug,
    courseSlug: assignment.courseSlug,
    learnerId,
    status,
    draft:
      draftFile && doc?.draft?.savedAt
        ? { file: draftFile, note: doc.draft.note ?? undefined, savedAt: doc.draft.savedAt }
        : undefined,
    attempts,
    extendedTo,
    extensionReason: doc?.extension?.reason ?? undefined,
  }
}

const loadSubmissions = cache(async (assignmentId: string) => {
  const payload = await lms()
  const result = await payload.find({
    collection: 'submissions',
    where: { assignment: { equals: dbId(assignmentId) } },
    depth: 1,
    limit: 0,
    pagination: false,
    ...trusted,
  })
  return result.docs
})

/** A learner's work on an assignment; `not-started` (or `missing`) when there is none. */
export async function getSubmission(
  assignment: Assignment,
  learnerId: string,
): Promise<Submission> {
  const docs = await loadSubmissions(assignment.id)
  return toSubmission(
    docs.find((doc) => refId(doc.learner) === learnerId),
    assignment,
    learnerId,
  )
}

/** A submission by id, with its assignment (authoring view). */
export async function findSubmissionById(id: string) {
  if (!isDbId(id)) return undefined
  const payload = await lms()
  const doc = await payload.findByID({
    collection: 'submissions',
    id: dbId(id),
    depth: 0,
    disableErrors: true,
    ...trusted,
  })
  const assignmentId = refId(doc?.assignment)
  if (!doc || !assignmentId) return undefined
  const assignmentDoc = await payload.findByID({
    collection: 'assignments',
    id: dbId(assignmentId),
    depth: 1,
    draft: true,
    ...trusted,
  })
  if (typeof assignmentDoc.course !== 'object') return undefined
  const assignment = await findAssignment(assignmentDoc.course.slug, assignmentDoc.slug)
  if (!assignment) return undefined
  const learnerId = refId(doc.learner) ?? ''
  return { assignment, submission: await getSubmission(assignment, learnerId) }
}

/** Every enrolled learner's work on an assignment, in roster order. */
export async function listSubmissions(assignment: Assignment) {
  const roster = await listRoster(assignment.courseSlug)
  return Promise.all(
    roster.flatMap((entry) =>
      entry.status === 'enrolled' && entry.person && entry.learnerId
        ? [
            getSubmission(assignment, entry.learnerId).then((submission) => ({
              learner: entry.person as Person,
              submission,
            })),
          ]
        : [],
    ),
  )
}

/** Work an instructor still has to look at. */
export function needsReview(submission: Submission) {
  return submission.status === 'submitted' || submission.status === 'resubmitted'
}

export function latestAttempt(submission: Submission) {
  return submission.attempts[submission.attempts.length - 1]
}

export function attemptLabel(number: number) {
  return number === 1 ? 'First submission' : `Revision ${number - 1}`
}

export function attemptScore(review: { scores: Record<string, number> } | undefined) {
  if (!review) return undefined
  return Object.values(review.scores).reduce((sum, score) => sum + score, 0)
}

export async function gradeHistory(submission: Submission): Promise<GradeEvent[]> {
  const course = await findCourse(submission.courseSlug)
  const instructor = await findPerson(course?.instructorId)
  const events: GradeEvent[] = []
  for (const attempt of submission.attempts) {
    events.push({
      at: attempt.submittedAt,
      label: attempt.number === 1 ? 'Submitted' : 'Resubmitted',
      detail: attempt.file.name,
    })
    if (attempt.review) {
      const reviewer = await findPerson(attempt.review.reviewerId)
      events.push({
        at: attempt.review.at,
        label: attempt.review.outcome === 'graded' ? 'Graded' : 'Revision requested',
        detail: reviewer ? `By ${reviewer.name}` : '',
      })
    } else {
      events.push({
        at: attempt.submittedAt,
        label: 'Awaiting review',
        detail: instructor ? `Assigned to ${instructor.name}` : 'Not reviewed yet',
      })
    }
  }
  return events
}

// Teaching team

export async function listTeam(
  courseSlug: string,
): Promise<(TeamMember & { person: Person; email: string })[]> {
  const courseId = await courseIdFor(courseSlug)
  if (courseId === undefined) return []
  const payload = await lms()
  const result = await payload.find({
    collection: 'course-team',
    where: { course: { equals: courseId } },
    depth: 1,
    limit: 0,
    pagination: false,
    sort: 'createdAt',
    ...trusted,
  })
  return result.docs.flatMap((doc) =>
    typeof doc.member === 'object'
      ? [
          {
            personId: String(doc.member.id),
            role: doc.role,
            person: toPerson(doc.member),
            email: doc.member.email,
          },
        ]
      : [],
  )
}

export const permissionLabels = {
  editContent: 'Edit course content',
  publishLessons: 'Publish lessons',
  gradeSubmissions: 'Grade submissions',
} as const

export type PermissionKey = keyof typeof permissionLabels

export function permissionsFor(role: TeamRole): Record<PermissionKey, Permission> {
  switch (role) {
    case 'instructor':
      return { editContent: 'allowed', publishLessons: 'allowed', gradeSubmissions: 'allowed' }
    case 'editor':
      return {
        editContent: 'allowed',
        publishLessons: 'requires-instructor',
        gradeSubmissions: 'not-allowed',
      }
    case 'grader':
      return {
        editContent: 'not-allowed',
        publishLessons: 'not-allowed',
        gradeSubmissions: 'allowed',
      }
  }
}

// Announcements

export async function listAnnouncements(courseSlug: string): Promise<Announcement[]> {
  const courseId = await courseIdFor(courseSlug)
  if (courseId === undefined) return []
  const payload = await lms()
  const common = {
    where: { course: { equals: courseId } },
    depth: 1,
    limit: 0,
    pagination: false,
    ...trusted,
  } as const
  const [mains, latests] = await Promise.all([
    payload.find({ collection: 'announcements', ...common }),
    payload.find({ collection: 'announcements', ...common, draft: true }),
  ])
  const latestById = new Map(latests.docs.map((doc) => [doc.id, doc]))
  return mains.docs
    .map((main): Announcement => {
      const posted = main._status === 'published'
      const doc: AnnouncementDoc = posted ? main : (latestById.get(main.id) ?? main)
      const linked = doc.linkedAssignment
      return {
        id: String(main.id),
        courseSlug,
        subject: doc.subject,
        message: doc.message,
        audience: doc.audience,
        linkedAssignment: linked && typeof linked === 'object' ? linked.slug : undefined,
        state: posted ? 'posted' : 'draft',
        at: (posted ? main.postedAt : undefined) ?? doc.updatedAt,
      }
    })
    .sort((a, b) => b.at.localeCompare(a.at))
}

function notFound(what: string): never {
  throw new Error(`Not found: ${what}`)
}

// Email recipients (for `./notify`). Kept to this section so it can move on its own.

/** Who an email goes to: an address and the name to greet them by. */
export type Recipient = { email: string; name: string; firstName: string }

function toRecipient(user: User): Recipient {
  const { name, firstName } = toPerson(user)
  return { email: user.email, name, firstName }
}

/** A person's email address and name, for notifying them. */
export async function findRecipient(userId: string): Promise<Recipient | undefined> {
  const user = await findUser(userId)
  return user?.email ? toRecipient(user) : undefined
}

/** Everyone enrolled in a course, with their email address. Invitations are left out. */
export async function listEnrolledRecipients(courseSlug: string): Promise<Recipient[]> {
  const seen = new Set<string>()
  return (await loadEnrollments(courseSlug)).flatMap((doc) => {
    const learner = doc.learner
    if (doc.status !== 'enrolled' || !learner || typeof learner !== 'object') return []
    const email = learner.email?.toLowerCase()
    if (!email || seen.has(email)) return []
    seen.add(email)
    return [toRecipient(learner)]
  })
}
