import type { Payload } from 'payload'

import { demoPeople, type DemoPerson } from './people'

/**
 * Demo links name people and records by token, since their database ids
 * change every time the demo is seeded:
 *
 * - `:maya`, `:alex`, … the person's id
 * - `:submission:maya` their Light study submission
 * - `:revision:<change note>` a version of Finding light, by its note
 * - `:file:<filename>` a document, by filename
 */
export async function resolveDemoPath(payload: Payload, path: string): Promise<string> {
  const tokens = [...path.matchAll(/:(submission|revision|file):([^/?&]+)|:([a-z]+)(?=[/?&]|$)/g)]
  let resolved = path
  for (const [token, kind, value, person] of tokens) {
    const id = await resolveToken(payload, kind, decodeURIComponent(value ?? ''), person)
    if (id) resolved = resolved.replace(token, id)
  }
  return resolved
}

const trusted = { overrideAccess: true, depth: 0, limit: 1 } as const

async function personId(payload: Payload, key: string) {
  const person = demoPeople[key as DemoPerson]
  if (!person) return undefined
  const { docs } = await payload.find({
    collection: 'users',
    where: { email: { equals: person.email } },
    ...trusted,
  })
  return docs[0]?.id
}

async function resolveToken(
  payload: Payload,
  kind: string | undefined,
  value: string,
  person: string | undefined,
): Promise<string | undefined> {
  if (person) return (await personId(payload, person))?.toString()

  if (kind === 'submission') {
    const learner = await personId(payload, value)
    const { docs } = await payload.find({
      collection: 'submissions',
      where: { learner: { equals: learner } },
      ...trusted,
    })
    return docs[0]?.id.toString()
  }

  if (kind === 'revision') {
    const { docs } = await payload.findVersions({
      collection: 'lessons',
      where: {
        'version.slug': { equals: 'finding-light' },
        'version.changeNote': { equals: value },
      },
      ...trusted,
    })
    return docs[0]?.id.toString()
  }

  if (kind === 'file') {
    const { docs } = await payload.find({
      collection: 'documents',
      where: { filename: { equals: value } },
      ...trusted,
    })
    return docs[0]?.id.toString()
  }
  return undefined
}
