import config from '@payload-config'
import { getPayload } from 'payload'
import { cache } from 'react'

/** The Payload instance, for server code. */
export const lms = cache(async () => getPayload({ config }))

type Ref = number | string | { id: number | string } | null | undefined

/** A relationship value, populated or not, as a string id. */
export function refId(value: Ref): string | undefined {
  if (value === null || value === undefined) return undefined
  return String(typeof value === 'object' ? value.id : value)
}

/** A string id from the app, as the number Payload's Postgres ids are. */
export function dbId(id: string | number): number {
  const value = Number(id)
  if (!Number.isInteger(value)) throw new Error(`Not a document id: ${id}`)
  return value
}

/** True when `id` could be a Payload document id. */
export function isDbId(id: string | undefined): id is string {
  return Boolean(id && /^\d+$/.test(id))
}
