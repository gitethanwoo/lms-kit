// @vitest-environment node
import { randomBytes } from 'node:crypto'

import config from '@/payload.config'
import { getPayload, type Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { migrateAuthSchema } from '@/auth/migrate'
import { demoPeople } from '@/lms/demo/people'
import { applyMoment, seedDemo } from '@/lms/demo/seed'
import * as queries from '@/lms/queries'

/**
 * Seeds the demo into the test database and reads it back through the query
 * layer, so the collections, the seed and the queries stay in step.
 */
let payload: Payload
const ids: Record<string, string> = {}

describe('LMS data', () => {
  beforeAll(async () => {
    process.env.LMS_DEMO_PASSWORD ||= randomBytes(18).toString('base64url')
    await migrateAuthSchema()
    payload = await getPayload({ config: await config })
    await seedDemo(payload, 'submitted')
    for (const [key, person] of Object.entries(demoPeople)) {
      const { docs } = await payload.find({
        collection: 'users',
        where: { email: { equals: person.email } },
        limit: 1,
        overrideAccess: true,
      })
      ids[key] = String(docs[0].id)
    }
  }, 120_000)

  it('shows instructors drafts and learners only published work', async () => {
    const authoring = await queries.getCourse('photographic-eye')
    expect(authoring.state).toBe('published')
    expect(authoring.pendingOutlineMoves).toBe(1)
    expect(queries.outlineItems(authoring).map((item) => item.slug)).toContain('framing-a-scene')
    expect(queries.findOutlineItem(authoring, 'finding-light')?.hasDraft).toBe(true)

    const learning = await queries.getCourse('photographic-eye', { view: 'learning' })
    expect(queries.learnerItems(learning).map((item) => item.slug)).toEqual([
      'getting-started',
      'finding-light',
      'reading-light',
      'working-with-shadow',
      'light-study',
    ])
    expect(await queries.findCourse('everyday-objects', { view: 'learning' })).toBeUndefined()
  })

  it('keeps a lesson draft apart from what learners see', async () => {
    const draft = await queries.getLesson('photographic-eye', 'finding-light')
    const published = await queries.getLesson('photographic-eye', 'finding-light', {
      view: 'learning',
    })
    expect(draft.draft).toBeDefined()
    expect(published.draft).toBeUndefined()
    expect(published.published?.blocks[0]).toMatchObject({
      type: 'text',
      text: 'Follow the edge where sunlight meets shade.',
    })
  })

  it('reads lesson history and the edit conflict', async () => {
    const history = await queries.lessonHistory('photographic-eye', 'finding-light')
    expect(history.map((revision) => revision.kind)).toEqual([
      'draft',
      'earlier',
      'published',
      'earlier',
      'earlier',
    ])
    expect(history[0].label).toBe('Draft · Reworded the opening')
    expect(history[1].label).toBe('Worksheet replaced')
    expect(history[1].authorId).toBe(ids.nora)

    const conflict = await queries.getEditConflict('photographic-eye', 'finding-light', ids.nora)
    expect(conflict).toMatchObject({ otherAuthorId: ids.jules })
    expect(
      await queries.getEditConflict('photographic-eye', 'finding-light', ids.jules),
    ).toBeUndefined()
  })

  it('versions the rubric with the assignment', async () => {
    const assignment = await queries.getAssignment('photographic-eye', 'light-study')
    expect(assignment.versions.map((version) => [version.number, version.state])).toEqual([
      [1, 'published'],
      [2, 'draft'],
    ])
    expect(queries.currentRubric(assignment).criteria.map((criterion) => criterion.id)).toEqual([
      'use-of-light',
      'composition',
    ])
  })

  it('follows Maya through her Light study', async () => {
    const assignment = await queries.getAssignment('photographic-eye', 'light-study')
    const statuses = async () =>
      Object.fromEntries(
        (await queries.listSubmissions(assignment)).map(({ learner, submission }) => [
          learner.firstName,
          submission.status,
        ]),
      )
    expect(await statuses()).toMatchObject({ Maya: 'submitted', Sam: 'submitted' })

    await applyMoment(payload, 'graded')
    const maya = await queries.getSubmission(assignment, ids.maya)
    expect(maya.status).toBe('graded')
    expect(maya.attempts).toHaveLength(2)
    expect(queries.attemptScore(maya.attempts[1].review)).toBe(9)
    expect(maya.attempts[0].review?.outcome).toBe('revision-requested')
    const alex = await queries.getSubmission(assignment, ids.alex)
    expect(alex.extendedTo).toBeDefined()
  })
})
