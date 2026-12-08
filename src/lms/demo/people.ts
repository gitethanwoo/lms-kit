import type { User } from '@/payload-types'

/**
 * The demo's cast. They sign in with `LMS_DEMO_PASSWORD`; with it unset there
 * is no demo: no seed, no /demo switcher, no person picker.
 */
export const demoPeople = {
  nora: { name: 'Nora Ellis', email: 'nora.ellis@example.com', role: 'instructor' },
  jules: { name: 'Jules Park', email: 'jules.park@example.com', role: 'learner' },
  theo: { name: 'Theo Lane', email: 'theo.lane@example.com', role: 'learner' },
  maya: { name: 'Maya Chen', email: 'maya.chen@example.com', role: 'learner' },
  alex: { name: 'Alex Rivera', email: 'alex.rivera@example.com', role: 'learner' },
  sam: { name: 'Sam Patel', email: 'sam.patel@example.com', role: 'learner' },
} as const satisfies Record<string, { name: string; email: string; role: User['role'] }>

export type DemoPerson = keyof typeof demoPeople

export const demoCourseSlugs = ['photographic-eye', 'everyday-objects'] as const

export function demoPassword() {
  return process.env.LMS_DEMO_PASSWORD || undefined
}

export function demoEnabled() {
  return Boolean(demoPassword())
}
