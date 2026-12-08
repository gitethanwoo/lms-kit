import type { Access, FieldAccess } from 'payload'

import { hasRole } from './roles'

/**
 * Access for the LMS collections, as seen through Payload's admin panel, REST,
 * GraphQL and MCP APIs.
 *
 * Staff (admins and instructors) manage everything there. Learners never read
 * course content through these APIs: the learning app reads it on the server,
 * checks enrollment itself, and passes the result to the page. Per-course team
 * roles (editor, grader) are enforced by the app's own checks in `@/lms/viewer`.
 */

export const isStaff: Access = ({ req }) => hasRole(req.user, 'admin', 'instructor')

export const isStaffField: FieldAccess = ({ req }) => hasRole(req.user, 'admin', 'instructor')

export const isSignedIn: Access = ({ req }) => Boolean(req.user)

/** Staff see everything; anyone else sees only rows whose `field` is themselves. */
export const staffOrSelf =
  (field: string): Access =>
  ({ req }) => {
    if (hasRole(req.user, 'admin', 'instructor')) return true
    if (!req.user) return false
    return { [field]: { equals: req.user.id } }
  }

/** Published documents are public; staff also see drafts. */
export const publishedOrStaff: Access = ({ req }) => {
  if (hasRole(req.user, 'admin', 'instructor')) return true
  return { _status: { equals: 'published' } }
}
