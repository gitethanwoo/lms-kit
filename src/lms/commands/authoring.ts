import type { Where } from 'payload'

import type {
  Assignment as AssignmentDoc,
  Course as CourseDoc,
  Lesson as LessonDoc,
  Quiz as QuizDoc,
} from '@/payload-types'

import { dbId, isDbId, lms, refId } from '../payload'
import { courseIdFor, getEditConflict, type OutlineCollection } from '../queries'
import type { ItemKind } from '../types'
import { can, canTeach, courseRole, Forbidden, type Viewer } from '../viewer'
import { as, Invalid, itemRef, payloadFile } from './shared'

/**
 * Writes for the instructor workspace: courses, outlines, lessons, quizzes and
 * assignments. See `./shared` for the pattern every command follows.
 *
 * Content is versioned. Saving writes a draft (`draft: true`) that learners
 * don't see; publishing sets `_status: 'published'`. Payload merges a partial
 * update over the save it finds latest by date, so every publish passes the
 * content in full: the latest save when publishing a draft, or the published
 * data when the draft must stay unpublished (archiving).
 */

const trusted = { overrideAccess: true } as const

const MAX_UPLOAD = 20 * 1024 * 1024

const kindCollection: Record<ItemKind, OutlineCollection> = {
  lesson: 'lessons',
  quiz: 'quizzes',
  assignment: 'assignments',
}

// Checks

function requireEdit(viewer: Viewer, courseSlug: string) {
  if (!can(viewer, courseSlug, 'editContent')) {
    throw new Forbidden('You can’t edit this course. Ask its instructor for editor access.')
  }
}

function requirePublish(viewer: Viewer, courseSlug: string) {
  if (!can(viewer, courseSlug, 'publishLessons')) {
    throw new Forbidden(
      'Only the course instructor can publish. Your changes are saved as a draft.',
    )
  }
}

function cleanText(value: unknown, { max, label }: { max: number; label: string }) {
  const text = typeof value === 'string' ? value.trim() : ''
  if (text.length > max) throw new Invalid(`${label} can be at most ${max} characters.`)
  return text
}

function requireText(value: unknown, { max, label }: { max: number; label: string }) {
  const text = cleanText(value, { max, label })
  if (!text) throw new Invalid(`Add ${label.toLowerCase()}.`)
  return text
}

function checkUpload(file: File, { kind, types }: { kind: string; types: string[] }) {
  if (!(file instanceof File) || file.size === 0) throw new Invalid(`Choose ${kind} to upload.`)
  if (file.size > MAX_UPLOAD)
    throw new Invalid(`That file is over 20 MB. Choose a smaller ${kind}.`)
  if (!types.includes(file.type)) throw new Invalid(`That file isn’t ${kind}.`)
}

// Reads for writing (latest saves, ids only)

async function courseId(courseSlug: string) {
  const id = await courseIdFor(courseSlug)
  if (id === undefined) throw new Invalid('That course no longer exists.')
  return id
}

async function latestCourse(courseSlug: string) {
  const payload = await lms()
  return payload.findByID({
    collection: 'courses',
    id: await courseId(courseSlug),
    depth: 0,
    draft: true,
    ...trusted,
  })
}

/** A course's page fields as saved, to publish them exactly as reviewed. */
function coursePageData(doc: CourseDoc) {
  return {
    title: doc.title,
    summary: doc.summary ?? '',
    outcomes: (doc.outcomes ?? []).map(({ id, text }) => ({ id, text })),
    prerequisite: doc.prerequisite ?? '',
    cover: doc.cover == null ? null : dbId(refId(doc.cover) as string),
  }
}

/** A course's outline as saved, to publish it exactly as reviewed. */
function courseModules(doc: CourseDoc) {
  return (doc.modules ?? []).map((module) => ({
    id: module.id,
    title: module.title,
    items: (module.items ?? []).map((item) => ({
      relationTo: item.relationTo,
      value: dbId(refId(item.value) as string),
    })),
  }))
}

/** A course's item by slug: its main document and latest save. */
async function findItem<C extends OutlineCollection>(
  collection: C,
  courseSlug: string,
  slug: string,
) {
  const payload = await lms()
  const where: Where = { course: { equals: await courseId(courseSlug) }, slug: { equals: slug } }
  const found =
    (await payload.find({ collection, where, depth: 0, limit: 1, ...trusted })).docs[0] ??
    (await payload.find({ collection, where, depth: 0, limit: 1, draft: true, ...trusted })).docs[0]
  if (!found) throw new Invalid('That item is no longer in this course.')
  const [main, latest] = await Promise.all([
    payload.findByID({ collection, id: found.id, depth: 0, ...trusted }),
    payload.findByID({ collection, id: found.id, depth: 0, draft: true, ...trusted }),
  ])
  return {
    main,
    latest,
    published: main._status === 'published',
    hasDraft: main._status === 'published' && latest._status === 'draft',
  }
}

/** Every lesson, quiz and assignment in a course: latest saves, depth 0. */
async function courseContent(id: number) {
  const payload = await lms()
  const common = { where: { course: { equals: id } }, depth: 0, limit: 0, pagination: false }
  const [lessons, quizzes, assignments] = await Promise.all([
    payload.find({ collection: 'lessons', ...common, draft: true, ...trusted }),
    payload.find({ collection: 'quizzes', ...common, draft: true, ...trusted }),
    payload.find({ collection: 'assignments', ...common, draft: true, ...trusted }),
  ])
  return { lessons: lessons.docs, quizzes: quizzes.docs, assignments: assignments.docs }
}

// Courses

/**
 * A new draft course with the viewer as its instructor, on its team, and one
 * empty module. `copyFrom` duplicates another course the viewer teaches: its
 * page, outline and content as drafts, without learners or grades.
 */
export async function createCourse(
  viewer: Viewer,
  input: { title: string; copyFrom?: string },
): Promise<{ slug: string }> {
  if (!canCreateCourses(viewer)) throw new Forbidden('Only instructors can create courses.')
  const title = requireText(input.title, { max: 120, label: 'A course title' })
  const payload = await lms()

  let source: CourseDoc | undefined
  if (input.copyFrom) {
    if (!courseRole(viewer, input.copyFrom))
      throw new Forbidden('You can only copy courses you teach.')
    source = await latestCourse(input.copyFrom)
  }

  const course = await payload.create({
    collection: 'courses',
    data: {
      title,
      instructor: viewer.user.id,
      summary: source?.summary ?? '',
      outcomes: (source?.outcomes ?? []).map(({ text }) => ({ text })),
      prerequisite: source?.prerequisite ?? '',
      cover: source?.cover ? dbId(refId(source.cover) as string) : null,
      modules: source ? [] : [{ title: 'Untitled module', items: [] }],
      changeNote: source ? `Copied from ${source.title}` : 'Created',
    },
    draft: true,
    ...as(viewer),
  })
  await payload.create({
    collection: 'course-team',
    data: { course: course.id, member: viewer.user.id, role: 'instructor' },
    ...trusted,
  })
  if (source) await copyOutline(viewer, source, course)
  return { slug: course.slug }
}

/** Removes array-row and block ids, so copies get their own. */
function withoutIds<T>(value: T): T {
  if (Array.isArray(value)) return value.map(withoutIds) as T
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => key !== 'id')
        .map(([key, v]) => [key, withoutIds(v)]),
    ) as T
  }
  return value
}

async function copyOutline(viewer: Viewer, source: CourseDoc, target: CourseDoc) {
  const payload = await lms()
  const lessonIds = new Map<number, number>()
  const prerequisites: { lesson: number; after: number }[] = []
  const modules: { title: string; items: ReturnType<typeof itemRef>[] }[] = []
  const note = `Copied from ${source.title}`

  for (const sourceModule of source.modules ?? []) {
    const items: ReturnType<typeof itemRef>[] = []
    for (const item of sourceModule.items ?? []) {
      const id = dbId(refId(item.value) as string)
      if (item.relationTo === 'lessons') {
        const doc = await payload.findByID({
          collection: 'lessons',
          id,
          depth: 0,
          draft: true,
          ...trusted,
        })
        if (doc.archived) continue
        const copy = await payload.create({
          collection: 'lessons',
          data: {
            title: doc.title,
            course: target.id,
            intro: doc.intro,
            format: doc.format,
            blocks: withoutIds(doc.blocks),
            release: { rule: 'immediately' },
            completion: doc.completion,
            transcript: withoutIds(doc.transcript),
            changeNote: note,
          },
          draft: true,
          ...as(viewer),
        })
        lessonIds.set(doc.id, copy.id)
        const after = doc.release?.rule === 'after' ? refId(doc.release.after) : undefined
        if (after) prerequisites.push({ lesson: copy.id, after: dbId(after) })
        items.push(itemRef('lesson', String(copy.id)))
      } else if (item.relationTo === 'quizzes') {
        const doc = await payload.findByID({
          collection: 'quizzes',
          id,
          depth: 0,
          draft: true,
          ...trusted,
        })
        const copy = await payload.create({
          collection: 'quizzes',
          data: {
            title: doc.title,
            course: target.id,
            attemptsAllowed: doc.attemptsAllowed,
            passMark: doc.passMark,
            showExplanations: doc.showExplanations,
            questions: withoutIds(doc.questions),
          },
          draft: true,
          ...as(viewer),
        })
        items.push(itemRef('quiz', String(copy.id)))
      } else {
        const doc = await payload.findByID({
          collection: 'assignments',
          id,
          depth: 0,
          draft: true,
          ...trusted,
        })
        const copy = await payload.create({
          collection: 'assignments',
          data: {
            title: doc.title,
            course: target.id,
            prompt: doc.prompt,
            requirement: doc.requirement,
            accepts: doc.accepts,
            revisions: doc.revisions,
            rubric: withoutIds(doc.rubric),
          },
          draft: true,
          ...as(viewer),
        })
        items.push(itemRef('assignment', String(copy.id)))
      }
    }
    modules.push({ title: sourceModule.title, items })
  }

  for (const { lesson, after } of prerequisites) {
    const copied = lessonIds.get(after)
    if (!copied) continue
    await payload.update({
      collection: 'lessons',
      id: lesson,
      data: { release: { rule: 'after', after: copied } },
      draft: true,
      ...as(viewer),
    })
  }
  await payload.update({
    collection: 'courses',
    id: target.id,
    data: { modules: modules.length ? modules : [{ title: 'Untitled module', items: [] }] },
    draft: true,
    ...as(viewer),
  })
}

export type OutlineInput = {
  /** The module's row id, for modules that are already saved. */
  id?: string
  title: string
  items: { kind: ItemKind; id: string }[]
}[]

type ModuleRow = { id?: string; title: string; items: ReturnType<typeof itemRef>[] }

/**
 * The outline as the person arranged it, checked against the course: items
 * must belong to it, and items the form doesn't show (archived lessons, or
 * ones added by someone else meanwhile) stay where they were.
 */
async function checkedOutline(courseSlug: string, outline: OutlineInput): Promise<ModuleRow[]> {
  if (!Array.isArray(outline) || outline.length === 0) {
    throw new Invalid('The outline needs at least one module.')
  }
  if (outline.length > 50) throw new Invalid('An outline can have at most 50 modules.')
  const course = await latestCourse(courseSlug)
  const content = await courseContent(course.id)
  const belongs = new Set([
    ...content.lessons.map((doc) => `lessons:${doc.id}`),
    ...content.quizzes.map((doc) => `quizzes:${doc.id}`),
    ...content.assignments.map((doc) => `assignments:${doc.id}`),
  ])
  const savedModuleIds = new Set((course.modules ?? []).map((module) => module.id))

  const seen = new Set<string>()
  const modules: ModuleRow[] = outline.map((module) => {
    const items = (Array.isArray(module.items) ? module.items : []).flatMap((item) => {
      const collection = kindCollection[item?.kind]
      if (!collection || !/^\d+$/.test(String(item.id))) return []
      const key = `${collection}:${item.id}`
      if (!belongs.has(key) || seen.has(key)) return []
      seen.add(key)
      return [itemRef(item.kind, String(item.id))]
    })
    return {
      id: module.id && savedModuleIds.has(module.id) ? module.id : undefined,
      title: cleanText(module.title, { max: 120, label: 'A module title' }) || 'Untitled module',
      items,
    }
  })

  // Put back anything the form didn't send, in its old place.
  ;(course.modules ?? []).forEach((saved, savedIndex) => {
    ;(saved.items ?? []).forEach((item, position) => {
      const id = refId(item.value)
      const key = `${item.relationTo}:${id}`
      if (!id || seen.has(key) || !belongs.has(key)) return
      seen.add(key)
      const target =
        modules.find((module) => module.id && module.id === saved.id) ??
        modules[Math.min(savedIndex, modules.length - 1)]
      target.items.splice(Math.min(position, target.items.length), 0, {
        relationTo: item.relationTo,
        value: dbId(id),
      })
    })
  })
  return modules
}

/** Saves the outline as a course draft, or publishes the course with it. */
export async function saveOutline(
  viewer: Viewer,
  courseSlug: string,
  outline: OutlineInput,
  { publish = false } = {},
) {
  requireEdit(viewer, courseSlug)
  if (publish) requirePublish(viewer, courseSlug)
  const modules = await checkedOutline(courseSlug, outline)
  const payload = await lms()
  await payload.update({
    collection: 'courses',
    id: await courseId(courseSlug),
    data: publish
      ? {
          ...coursePageData(await latestCourse(courseSlug)),
          modules,
          changeNote: '',
          _status: 'published',
        }
      : { modules, changeNote: 'Outline changed' },
    draft: !publish,
    ...as(viewer),
  })
}

/**
 * Creates a lesson, quiz or assignment as a draft and adds it to the end of a
 * module, saving the outline as the person has it.
 */
export async function addOutlineItem(
  viewer: Viewer,
  courseSlug: string,
  outline: OutlineInput,
  add: { module: number; kind: ItemKind; title: string },
) {
  requireEdit(viewer, courseSlug)
  const collection = kindCollection[add.kind]
  if (!collection) throw new Invalid('Choose a lesson, quiz or assignment.')
  const title = requireText(add.title, { max: 120, label: 'A title' })
  if (!Number.isInteger(add.module) || !outline[add.module]) {
    throw new Invalid('That module is no longer in the outline.')
  }
  const course = await courseId(courseSlug)
  const payload = await lms()

  let created: { id: number; slug: string }
  if (collection === 'lessons') {
    created = await payload.create({
      collection,
      data: {
        title,
        course,
        format: 'reading',
        blocks: [],
        release: { rule: 'immediately' },
        completion: 'learner-marks-complete',
        changeNote: 'Created',
      },
      draft: true,
      ...as(viewer),
    })
  } else if (collection === 'quizzes') {
    created = await payload.create({
      collection,
      data: {
        title,
        course,
        attemptsAllowed: 2,
        passMark: 0,
        showExplanations: true,
        questions: [],
      },
      draft: true,
      ...as(viewer),
    })
  } else {
    created = await payload.create({
      collection,
      // A draft may leave the prompt empty; publishing asks for it.
      data: { title, course, prompt: '', revisions: 'when-requested', rubric: [] },
      draft: true,
      ...as(viewer),
    })
  }

  const next = outline.map((module, index) =>
    index === add.module
      ? { ...module, items: [...(module.items ?? []), { kind: add.kind, id: String(created.id) }] }
      : module,
  )
  await saveOutline(viewer, courseSlug, next)
  return { slug: created.slug }
}

/** The course page: title, summary, outcomes, prerequisite and cover. */
export async function saveCoursePage(
  viewer: Viewer,
  courseSlug: string,
  input: {
    title: string
    summary: string
    outcomes: string[]
    prerequisite: string
    cover?: File
    removeCover?: boolean
  },
  { publish = false } = {},
) {
  requireEdit(viewer, courseSlug)
  if (publish) requirePublish(viewer, courseSlug)
  const title = requireText(input.title, { max: 120, label: 'A course title' })
  const summary = cleanText(input.summary, { max: 1000, label: 'The summary' })
  const prerequisite = cleanText(input.prerequisite, { max: 300, label: 'The prerequisite' })
  const outcomes = (Array.isArray(input.outcomes) ? input.outcomes : [])
    .map((outcome) => cleanText(outcome, { max: 200, label: 'An outcome' }))
    .filter(Boolean)
  if (outcomes.length > 12) throw new Invalid('List at most 12 outcomes.')

  const payload = await lms()
  let cover: number | null | undefined
  if (input.cover && input.cover.size > 0) {
    checkUpload(input.cover, { kind: 'an image', types: ['image/jpeg', 'image/png', 'image/webp'] })
    const media = await payload.create({
      collection: 'media',
      data: { alt: `Cover for ${title}` },
      file: await payloadFile(input.cover),
      ...as(viewer),
    })
    cover = media.id
  } else if (input.removeCover) {
    cover = null
  }

  await payload.update({
    collection: 'courses',
    id: await courseId(courseSlug),
    data: {
      title,
      summary,
      prerequisite,
      outcomes: outcomes.map((text) => ({ text })),
      ...(cover !== undefined ? { cover } : {}),
      ...(publish
        ? {
            modules: courseModules(await latestCourse(courseSlug)),
            changeNote: '',
            _status: 'published' as const,
          }
        : { changeNote: 'Course page changed' }),
    },
    draft: !publish,
    ...as(viewer),
  })
}

// Lessons

type LessonBlockData = NonNullable<LessonDoc['blocks']>[number]

export type LessonBlockInput =
  | { type: 'text'; id?: string; text: string }
  | { type: 'video' | 'file'; id: string }
  /** A new video block: `video` is a video uploaded to this course (see `./media`). */
  | { type: 'video'; video: string }
  /** A new file block: `upload` names the uploaded PDF in the form. */
  | { type: 'file'; upload: string }

/** Page count of a PDF, when its page objects are readable; otherwise unknown. */
function pdfPages(data: Buffer) {
  const count = data.toString('latin1').match(/\/Type\s*\/Page(?![a-z])/g)?.length ?? 0
  return count > 0 ? count : undefined
}

async function createDocument(viewer: Viewer, file: File) {
  checkUpload(file, { kind: 'a PDF', types: ['application/pdf'] })
  const payload = await lms()
  const upload = await payloadFile(file)
  return payload.create({
    collection: 'documents',
    data: { pages: pdfPages(upload.data) },
    file: upload,
    ...as(viewer),
  })
}

/** A video's id, checked to belong to this course. */
async function courseVideoId(courseSlug: string, videoId: unknown) {
  const courseId = await courseIdFor(courseSlug)
  const payload = await lms()
  const video =
    typeof videoId === 'string' && isDbId(videoId)
      ? await payload.findByID({
          collection: 'videos',
          id: dbId(videoId),
          depth: 0,
          disableErrors: true,
          overrideAccess: true,
        })
      : null
  if (!video || refId(video.course) !== String(courseId)) {
    throw new Invalid('That video isn’t part of this course. Upload it again.')
  }
  return video.id
}

/**
 * Saves a lesson's content as a draft. Text comes from the person; video and
 * file blocks are kept by id from the latest save, never taken from the form.
 */
export async function saveLessonDraft(
  viewer: Viewer,
  courseSlug: string,
  lessonSlug: string,
  input: { blocks: LessonBlockInput[]; changeNote: string; uploads: Map<string, File> },
) {
  requireEdit(viewer, courseSlug)
  const { latest } = await findItem('lessons', courseSlug, lessonSlug)
  const changeNote = cleanText(input.changeNote, { max: 120, label: 'The note' })
  if (!Array.isArray(input.blocks) || input.blocks.length > 200) {
    throw new Invalid('That lesson has too many blocks to save.')
  }
  const saved = new Map((latest.blocks ?? []).map((block) => [block.id, block]))

  const blocks: LessonBlockData[] = []
  for (const block of input.blocks) {
    if (block.type === 'text') {
      const body = cleanText(block.text, { max: 20_000, label: 'A text block' })
      if (!body) continue
      const previous = block.id ? saved.get(block.id) : undefined
      blocks.push({
        blockType: 'text',
        body,
        ...(previous?.blockType === 'text' ? { id: previous.id } : {}),
      })
    } else if ('upload' in block) {
      const file = input.uploads.get(block.upload)
      if (!file) throw new Invalid('A file didn’t finish uploading. Choose it again.')
      const document = await createDocument(viewer, file)
      blocks.push({ blockType: 'file', document: document.id })
    } else if ('video' in block) {
      blocks.push({ blockType: 'video', video: await courseVideoId(courseSlug, block.video) })
    } else {
      const previous = saved.get(block.id)
      if (previous && previous.blockType === block.type) blocks.push(previous)
    }
  }

  const format = blocks.some((block) => block.blockType === 'video') ? 'video' : 'reading'
  const payload = await lms()
  await payload.update({
    collection: 'lessons',
    id: latest.id,
    data: { blocks, changeNote, format },
    draft: true,
    ...as(viewer),
  })
}

/** Publishes the lesson's latest draft, with an optional note on what changed. */
export async function publishLesson(
  viewer: Viewer,
  courseSlug: string,
  lessonSlug: string,
  input: { changeNote?: string } = {},
) {
  requirePublish(viewer, courseSlug)
  const changeNote = cleanText(input.changeNote ?? '', { max: 120, label: 'The note' })
  const { latest, published, hasDraft } = await findItem('lessons', courseSlug, lessonSlug)
  if (published && !hasDraft) throw new Invalid('There are no changes to publish.')
  const payload = await lms()
  await payload.update({
    collection: 'lessons',
    id: latest.id,
    data: { ...lessonData(latest), changeNote, _status: 'published' },
    ...as(viewer),
  })
}

/**
 * Uploads a replacement PDF and swaps it into the draft of this lesson, or of
 * every lesson the viewer may edit that uses the file.
 */
export async function replaceLessonFile(
  viewer: Viewer,
  courseSlug: string,
  lessonSlug: string,
  input: { fileId: string; file: File; scope: 'this' | 'all' },
) {
  requireEdit(viewer, courseSlug)
  const { main, latest } = await findItem('lessons', courseSlug, lessonSlug)
  const fileId = Number(input.fileId)
  const holds = (block: LessonBlockData) =>
    block.blockType === 'file' && refId(block.document) === String(fileId)
  const uses = (doc: LessonDoc) => (doc.blocks ?? []).some(holds)
  // Blocks that show this file to learners now, even if the draft already swapped it.
  const publishedBlocks = new Set(
    main._status === 'published' ? (main.blocks ?? []).filter(holds).map((block) => block.id) : [],
  )
  const replaces = (lesson: LessonDoc) => (block: LessonBlockData) =>
    block.blockType === 'file' &&
    (holds(block) || (lesson.id === latest.id && publishedBlocks.has(block.id)))
  if (!Number.isInteger(fileId) || !(latest.blocks ?? []).some(replaces(latest))) {
    throw new Invalid('This lesson no longer uses that file.')
  }
  const payload = await lms()
  const current = await payload.findByID({
    collection: 'documents',
    id: fileId,
    depth: 0,
    ...trusted,
  })
  const replacement = await createDocument(viewer, input.file)

  let lessons: LessonDoc[] = [latest]
  if (input.scope === 'all') {
    const all = await payload.find({
      collection: 'lessons',
      depth: 0,
      limit: 0,
      pagination: false,
      draft: true,
      ...trusted,
    })
    const courses = await payload.find({
      collection: 'courses',
      where: { id: { in: [...new Set(all.docs.map((doc) => refId(doc.course)))] } },
      depth: 0,
      limit: 0,
      pagination: false,
      ...trusted,
    })
    const slugOf = new Map(courses.docs.map((doc) => [String(doc.id), doc.slug]))
    lessons = [
      latest,
      ...all.docs.filter((doc) => {
        const slug = slugOf.get(refId(doc.course) ?? '')
        return (
          doc.id !== latest.id &&
          uses(doc) &&
          slug !== undefined &&
          can(viewer, slug, 'editContent')
        )
      }),
    ]
  }

  for (const lesson of lessons) {
    const swap = replaces(lesson)
    await payload.update({
      collection: 'lessons',
      id: lesson.id,
      data: {
        blocks: (lesson.blocks ?? []).map((block) =>
          block.blockType === 'file' && swap(block)
            ? { ...block, document: replacement.id }
            : block,
        ),
        changeNote: `Replaced ${current.filename ?? 'a file'}`,
      },
      draft: true,
      ...as(viewer),
    })
  }
  return { replaced: lessons.length }
}

/** Copies an earlier version's content into a new draft. Learners keep the published lesson. */
export async function restoreLessonVersion(
  viewer: Viewer,
  courseSlug: string,
  lessonSlug: string,
  versionId: string,
) {
  requireEdit(viewer, courseSlug)
  const { latest } = await findItem('lessons', courseSlug, lessonSlug)
  if (!/^\d+$/.test(versionId)) throw new Invalid('That version no longer exists.')
  const payload = await lms()
  const version = await payload.findVersionByID({
    collection: 'lessons',
    id: versionId,
    depth: 0,
    disableErrors: true,
    ...trusted,
  })
  if (!version || refId(version.parent as number | LessonDoc) !== String(latest.id)) {
    throw new Invalid('That version no longer exists.')
  }
  const doc = version.version as LessonDoc
  const label = doc.changeNote ? `“${doc.changeNote}”` : 'an earlier version'
  await payload.update({
    collection: 'lessons',
    id: latest.id,
    data: {
      title: doc.title,
      intro: doc.intro,
      format: doc.format,
      blocks: doc.blocks,
      transcript: doc.transcript,
      changeNote: `Restored ${label}`,
    },
    draft: true,
    ...as(viewer),
  })
}

/**
 * Saves the resolved opening paragraph as a new draft by the viewer, which
 * ends the conflict. Fails if the lesson was saved again in the meantime.
 */
export async function resolveLessonConflict(
  viewer: Viewer,
  courseSlug: string,
  lessonSlug: string,
  input: { text: string; theirVersionId: string },
) {
  requireEdit(viewer, courseSlug)
  const text = requireText(input.text, { max: 20_000, label: 'The resolved paragraph' })
  const conflict = await getEditConflict(courseSlug, lessonSlug, viewer.person.id)
  if (!conflict) throw new Invalid('These edits were already resolved.')
  if (conflict.theirVersionId !== input.theirVersionId) {
    throw new Invalid('Someone saved this lesson again. Reload to see the latest edits.')
  }
  const { latest } = await findItem('lessons', courseSlug, lessonSlug)
  const blocks = [...(latest.blocks ?? [])]
  const index = blocks.findIndex((block) => block.blockType === 'text')
  const opening = blocks[index]
  if (opening?.blockType === 'text') blocks[index] = { ...opening, body: text }
  else blocks.unshift({ blockType: 'text', body: text })

  const payload = await lms()
  await payload.update({
    collection: 'lessons',
    id: latest.id,
    data: { blocks, changeNote: 'Resolved overlapping edits' },
    draft: true,
    ...as(viewer),
  })
}

/** A lesson's own fields, ids only, ready to write back. */
function lessonData(doc: LessonDoc) {
  const after = doc.release?.rule === 'after' ? refId(doc.release.after) : undefined
  return {
    title: doc.title,
    intro: doc.intro,
    format: doc.format,
    blocks: (doc.blocks ?? []).map((block): LessonBlockData => {
      switch (block.blockType) {
        case 'text':
          return { id: block.id, blockType: 'text', body: block.body }
        case 'video':
          return { id: block.id, blockType: 'video', video: dbId(refId(block.video) as string) }
        case 'file':
          return {
            id: block.id,
            blockType: 'file',
            document: dbId(refId(block.document) as string),
          }
      }
    }),
    release: after
      ? { rule: 'after' as const, after: dbId(after) }
      : { rule: 'immediately' as const },
    completion: doc.completion,
    transcript: (doc.transcript ?? []).map(({ id, text }) => ({ id, text })),
    changeNote: doc.changeNote ?? '',
  }
}

/**
 * Archives a lesson (or brings it back) without publishing anyone's pending
 * draft: the published version is published again with the flag, then the
 * newer draft, if any, is saved again on top with the same flag.
 */
export async function setLessonArchived(
  viewer: Viewer,
  courseSlug: string,
  lessonSlug: string,
  archived: boolean,
) {
  requirePublish(viewer, courseSlug)
  const { main, latest, published, hasDraft } = await findItem('lessons', courseSlug, lessonSlug)
  if (Boolean(main.archived) === archived && Boolean(latest.archived) === archived) {
    throw new Invalid(archived ? 'This lesson is already archived.' : 'This lesson isn’t archived.')
  }
  const payload = await lms()
  const note = archived ? 'Archived' : 'Restored from the archive'

  if (!published) {
    await payload.update({
      collection: 'lessons',
      id: latest.id,
      data: { ...lessonData(latest), archived, changeNote: note },
      draft: true,
      ...as(viewer),
    })
    return
  }
  await payload.update({
    collection: 'lessons',
    id: main.id,
    data: { ...lessonData(main), archived, changeNote: note, _status: 'published' },
    ...as(viewer),
  })
  if (hasDraft) {
    await payload.update({
      collection: 'lessons',
      id: latest.id,
      data: { ...lessonData(latest), archived },
      draft: true,
      ...as(viewer),
    })
  }
}

export type AccessRuleInput = {
  lessonId: string
  release: { rule: 'immediately' } | { rule: 'after'; after: string }
  completion: LessonDoc['completion']
}

/** Saves lessons' release and completion rules as drafts. */
export async function saveAccessRules(
  viewer: Viewer,
  courseSlug: string,
  rules: AccessRuleInput[],
) {
  requireEdit(viewer, courseSlug)
  if (!Array.isArray(rules) || rules.length === 0)
    throw new Invalid('There are no changes to save.')
  const { lessons } = await courseContent(await courseId(courseSlug))
  const byId = new Map(lessons.map((lesson) => [String(lesson.id), lesson]))

  // Where each lesson's prerequisite points once these rules apply.
  const after = new Map(
    lessons.map((lesson) => [
      String(lesson.id),
      lesson.release?.rule === 'after' ? refId(lesson.release.after) : undefined,
    ]),
  )
  const changes = rules.map((rule) => {
    const lesson = byId.get(String(rule.lessonId))
    if (!lesson) throw new Invalid('A lesson is no longer in this course. Reload and try again.')
    if (rule.completion !== 'learner-marks-complete' && rule.completion !== 'after-video') {
      throw new Invalid(`Choose how ${lesson.title} is completed.`)
    }
    if (rule.completion === 'after-video' && lesson.format !== 'video') {
      throw new Invalid(`${lesson.title} has no video, so learners mark it complete.`)
    }
    let prerequisite: string | undefined
    if (rule.release?.rule === 'after') {
      prerequisite = String(rule.release.after)
      if (!byId.has(prerequisite))
        throw new Invalid(`Choose a lesson to finish before ${lesson.title}.`)
      if (prerequisite === String(lesson.id)) {
        throw new Invalid(`${lesson.title} can’t require itself.`)
      }
    } else if (rule.release?.rule !== 'immediately') {
      throw new Invalid(`Choose when ${lesson.title} opens.`)
    }
    after.set(String(lesson.id), prerequisite)
    return { lesson, prerequisite, completion: rule.completion }
  })

  for (const { lesson } of changes) {
    const visited = new Set<string>()
    let next = after.get(String(lesson.id))
    while (next) {
      if (next === String(lesson.id) || visited.has(next)) {
        throw new Invalid(
          `${lesson.title} would wait on a lesson that waits on it. Choose another prerequisite.`,
        )
      }
      visited.add(next)
      next = after.get(next)
    }
  }

  const payload = await lms()
  for (const { lesson, prerequisite, completion } of changes) {
    const current = lesson.release?.rule === 'after' ? refId(lesson.release.after) : undefined
    if (current === prerequisite && lesson.completion === completion) continue
    await payload.update({
      collection: 'lessons',
      id: lesson.id,
      data: {
        release: prerequisite
          ? { rule: 'after', after: dbId(prerequisite) }
          : { rule: 'immediately', after: null },
        completion,
        changeNote: 'Access rules changed',
      },
      draft: true,
      ...as(viewer),
    })
  }
}

// Assignments

export const requirementOptions = {
  'one-photo': { requirement: 'One photograph', accepts: 'JPG or PNG' },
  'up-to-three': { requirement: 'Up to three photographs', accepts: 'JPG or PNG' },
  document: { requirement: 'One document', accepts: 'PDF' },
} as const

export type AssignmentInput = {
  prompt: string
  /** UTC ISO, or empty for no due date. */
  dueAt: string
  /** A key of `requirementOptions`, or `current` to keep what is saved. */
  requirement: string
  revisions: AssignmentDoc['revisions']
  rubric: { id?: string; title: string; points: number }[]
}

function sameRubric(a: AssignmentDoc['rubric'], b: AssignmentDoc['rubric']) {
  const shape = (rubric: AssignmentDoc['rubric']) =>
    JSON.stringify((rubric ?? []).map(({ id, title, points }) => [id, title, points]))
  return shape(a) === shape(b)
}

/** Attempts handed in for an assignment, by any learner. */
export async function submittedWork(assignmentId: number) {
  const payload = await lms()
  const submissions = await payload.find({
    collection: 'submissions',
    where: { assignment: { equals: assignmentId } },
    depth: 0,
    limit: 0,
    pagination: false,
    ...trusted,
  })
  return submissions.docs.reduce((sum, doc) => sum + (doc.attempts?.length ?? 0), 0)
}

/**
 * Saves an assignment as a draft. The rubric is versioned with it: learners
 * are graded against the published rubric until this draft is published.
 * Criterion ids are kept, since grades refer to them.
 */
export async function saveAssignment(
  viewer: Viewer,
  courseSlug: string,
  assignmentSlug: string,
  input: AssignmentInput,
) {
  requireEdit(viewer, courseSlug)
  const { main, latest } = await findItem('assignments', courseSlug, assignmentSlug)
  const prompt = cleanText(input.prompt, { max: 5000, label: 'The prompt' })
  let dueAt: string | null = null
  if (input.dueAt) {
    const time = Date.parse(input.dueAt)
    if (Number.isNaN(time)) throw new Invalid('Enter the due date as a date and time.')
    dueAt = new Date(time).toISOString()
  }
  const option =
    input.requirement === 'current'
      ? { requirement: latest.requirement ?? '', accepts: latest.accepts ?? '' }
      : requirementOptions[input.requirement as keyof typeof requirementOptions]
  if (!option) throw new Invalid('Choose what learners hand in.')
  if (input.revisions !== 'when-requested' && input.revisions !== 'never') {
    throw new Invalid('Choose whether learners may revise their work.')
  }

  const known = new Set(
    [...(main.rubric ?? []), ...(latest.rubric ?? [])].flatMap((row) => (row.id ? [row.id] : [])),
  )
  if (!Array.isArray(input.rubric) || input.rubric.length > 20) {
    throw new Invalid('A rubric can have at most 20 criteria.')
  }
  const seen = new Set<string>()
  const rubric = input.rubric.map((criterion, index) => {
    const title = requireText(criterion.title, {
      max: 120,
      label: `A name for criterion ${index + 1}`,
    })
    const points = Number(criterion.points)
    if (!Number.isInteger(points) || points < 1 || points > 100) {
      throw new Invalid(`Give ${title} between 1 and 100 points.`)
    }
    const id =
      criterion.id && known.has(criterion.id) && !seen.has(criterion.id) ? criterion.id : undefined
    if (id) seen.add(id)
    return { ...(id ? { id } : {}), title, points }
  })

  const payload = await lms()
  await payload.update({
    collection: 'assignments',
    id: latest.id,
    data: { prompt, dueAt, ...option, revisions: input.revisions, rubric },
    draft: true,
    ...as(viewer),
  })
}

/**
 * True when publishing the assignment's draft would change the rubric that
 * submitted work is graded against.
 */
export async function rubricChangeAffectsWork(courseSlug: string, assignmentSlug: string) {
  const { main, latest, published } = await findItem('assignments', courseSlug, assignmentSlug)
  if (!published || sameRubric(main.rubric, latest.rubric)) return false
  return (await submittedWork(main.id)) > 0
}

/** Publishes the assignment's draft, rubric included. */
export async function publishAssignment(
  viewer: Viewer,
  courseSlug: string,
  assignmentSlug: string,
) {
  requirePublish(viewer, courseSlug)
  const { latest, published, hasDraft } = await findItem('assignments', courseSlug, assignmentSlug)
  if (published && !hasDraft) throw new Invalid('There are no changes to publish.')
  if (!latest.prompt?.trim()) throw new Invalid('Add a prompt before publishing.')
  if (!latest.rubric?.length)
    throw new Invalid('Add at least one rubric criterion before publishing.')
  const payload = await lms()
  await payload.update({
    collection: 'assignments',
    id: latest.id,
    data: {
      title: latest.title,
      prompt: latest.prompt,
      requirement: latest.requirement,
      accepts: latest.accepts,
      revisions: latest.revisions,
      dueAt: latest.dueAt ?? null,
      rubric: latest.rubric.map(({ id, title, points }) => ({ id, title, points })),
      _status: 'published',
    },
    ...as(viewer),
  })
}

// Quizzes

export type QuizInput = {
  attemptsAllowed: number
  passMark: number
  showExplanations: boolean
  questions: {
    id?: string
    label: string
    prompt: string
    /** Keep the image the question has now. */
    keepImage: boolean
    /** A new image: names the uploaded file in the form. */
    upload?: string
    /** A copy of another saved question: use that question's image. */
    imageFrom?: string
    choices: { id?: string; text: string; correct: boolean }[]
    explanation: string
  }[]
}

type QuestionData = NonNullable<QuizDoc['questions']>[number]

/** Saves a quiz as a draft, or publishes it. Only one choice per question is correct. */
export async function saveQuiz(
  viewer: Viewer,
  courseSlug: string,
  quizSlug: string,
  input: QuizInput,
  uploads: Map<string, File>,
  { publish = false } = {},
) {
  requireEdit(viewer, courseSlug)
  if (publish) requirePublish(viewer, courseSlug)
  const { latest } = await findItem('quizzes', courseSlug, quizSlug)
  const attemptsAllowed = Number(input.attemptsAllowed)
  if (!Number.isInteger(attemptsAllowed) || attemptsAllowed < 1 || attemptsAllowed > 10) {
    throw new Invalid('Allow between 1 and 10 attempts.')
  }
  if (!Array.isArray(input.questions) || input.questions.length > 100) {
    throw new Invalid('A quiz can have at most 100 questions.')
  }
  const saved = new Map((latest.questions ?? []).map((question) => [question.id, question]))
  const payload = await lms()

  const questions: QuestionData[] = []
  for (const [index, question] of input.questions.entries()) {
    const number = index + 1
    const previous = question.id ? saved.get(question.id) : undefined
    const prompt = cleanText(question.prompt, { max: 1000, label: `Question ${number}` })
    const label = cleanText(question.label, { max: 80, label: `Question ${number}’s name` })
    const savedChoices = new Set(
      (previous?.choices ?? []).flatMap((choice) => (choice.id ? [choice.id] : [])),
    )
    const choices = (Array.isArray(question.choices) ? question.choices : []).map((choice) => ({
      ...(choice.id && savedChoices.has(choice.id) ? { id: choice.id } : {}),
      text: cleanText(choice.text, { max: 300, label: `A choice in question ${number}` }),
      correct: choice.correct === true,
    }))
    if (choices.filter((choice) => choice.correct).length > 1) {
      throw new Invalid(`Mark one correct choice in question ${number}.`)
    }
    if (publish) {
      if (!prompt) throw new Invalid(`Write question ${number} before publishing.`)
      if (
        choices.filter((choice) => choice.text).length < 2 ||
        choices.some((choice) => !choice.text)
      ) {
        throw new Invalid(`Question ${number} needs at least two choices, none left empty.`)
      }
      if (!choices.some((choice) => choice.correct)) {
        throw new Invalid(`Mark the correct choice in question ${number}.`)
      }
    }

    let image: number | null = null
    if (question.upload) {
      const file = uploads.get(question.upload)
      if (!file)
        throw new Invalid(`The image for question ${number} didn’t upload. Choose it again.`)
      checkUpload(file, { kind: 'an image', types: ['image/jpeg', 'image/png', 'image/webp'] })
      const media = await payload.create({
        collection: 'media',
        data: { alt: prompt || label || `Image for question ${number}` },
        file: await payloadFile(file),
        ...as(viewer),
      })
      image = media.id
    } else if (question.keepImage) {
      const source = previous ?? (question.imageFrom ? saved.get(question.imageFrom) : undefined)
      if (source?.image) image = dbId(refId(source.image) as string)
    }

    questions.push({
      ...(previous?.id ? { id: previous.id } : {}),
      label: label || `Question ${number}`,
      prompt,
      image,
      choices,
      explanation: cleanText(question.explanation, {
        max: 1000,
        label: `Question ${number}’s explanation`,
      }),
    })
  }
  if (publish && questions.length === 0) throw new Invalid('Add a question before publishing.')
  const passMark = Number(input.passMark)
  if (!Number.isInteger(passMark) || passMark < 0 || passMark > questions.length) {
    throw new Invalid(`Set a pass mark between 0 and ${questions.length}.`)
  }

  await payload.update({
    collection: 'quizzes',
    id: latest.id,
    data: {
      title: latest.title,
      attemptsAllowed,
      passMark,
      showExplanations: input.showExplanations === true,
      questions,
      ...(publish ? { _status: 'published' as const } : {}),
    },
    draft: !publish,
    ...as(viewer),
  })
}

/** True when the viewer may create courses. */
export function canCreateCourses(viewer: Viewer) {
  return canTeach(viewer) && (viewer.isAdmin || viewer.user.role === 'instructor')
}
