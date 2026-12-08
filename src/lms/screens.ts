import type { Moment } from './demo/moments'

/**
 * Every screen in the flow atlas and the route that renders it. The screen
 * index (/screens) and the screens smoke test read this list.
 *
 * `href` includes any `?moment=` or state params needed to show exactly the
 * state the atlas depicts.
 */
export type Journey =
  | 'Build a course'
  | 'Change published work'
  | 'Learn'
  | 'Assignment'
  | 'Teach'

export type Screen = {
  number: string
  title: string
  role: 'instructor' | 'learner'
  journey: Journey
  href: string
  moment?: Moment
}

const c = '/teach/courses/photographic-eye'
const l = '/learning/photographic-eye'

export const screens: Screen[] = [
  // Instructor: build a course
  { number: '01', title: 'Resume work', role: 'instructor', journey: 'Build a course', href: '/teach/courses?view=drafts' },
  { number: '02', title: 'Create a course', role: 'instructor', journey: 'Build a course', href: '/teach/courses/new' },
  { number: '03', title: 'Plan the outline', role: 'instructor', journey: 'Build a course', href: `${c}/outline` },
  { number: '04', title: 'Edit the course page', role: 'instructor', journey: 'Build a course', href: `${c}/landing` },
  { number: '05', title: 'Compose a lesson', role: 'instructor', journey: 'Build a course', href: `${c}/lessons/finding-light` },
  { number: '07', title: 'Define an assignment', role: 'instructor', journey: 'Build a course', href: `${c}/assignments/light-study` },
  { number: '34', title: 'Build a quiz', role: 'instructor', journey: 'Build a course', href: `${c}/quizzes/reading-light` },
  { number: '08', title: 'Sequence lessons', role: 'instructor', journey: 'Build a course', href: `${c}/access?lesson=working-with-shadow` },

  // Instructor: change published work
  { number: '06', title: 'Replace media', role: 'instructor', journey: 'Change published work', href: `${c}/lessons/finding-light/replace?file=light-journal&state=interrupted` },
  { number: '09', title: 'Review and publish', role: 'instructor', journey: 'Change published work', href: `${c}/lessons/finding-light/review` },
  { number: '31', title: 'Resolve a conflict', role: 'instructor', journey: 'Change published work', href: `${c}/lessons/finding-light/resolve` },
  { number: '33', title: 'Restore a version', role: 'instructor', journey: 'Change published work', href: `${c}/lessons/finding-light/history?revision=fl-worksheet` },
  { number: '30', title: 'Version an assignment', role: 'instructor', journey: 'Change published work', href: `${c}/assignments/light-study/update` },
  { number: '10', title: 'Archive a lesson', role: 'instructor', journey: 'Change published work', href: `${c}/lessons/working-with-shadow/archive` },
  { number: '32', title: 'Follow an old link', role: 'learner', journey: 'Change published work', href: `${l}/lessons/working-with-shadow?moment=lesson-archived`, moment: 'lesson-archived' },

  // Learner
  { number: '11', title: 'Discover a course', role: 'learner', journey: 'Learn', href: '/discover/photographic-eye?as=visitor' },
  { number: '12', title: 'Enroll and start', role: 'learner', journey: 'Learn', href: `${l}?moment=enrolled&welcome=1`, moment: 'enrolled' },
  { number: '13', title: 'Find the next task', role: 'learner', journey: 'Learn', href: '/learning?moment=watching', moment: 'watching' },
  { number: '14', title: 'Resume a lesson', role: 'learner', journey: 'Learn', href: `${l}/lessons/finding-light?moment=watching`, moment: 'watching' },
  { number: '15', title: 'Take a quiz', role: 'learner', journey: 'Learn', href: `${l}/quizzes/reading-light?moment=quiz&restored=1`, moment: 'quiz' },
  { number: '26', title: 'Quiz results', role: 'learner', journey: 'Learn', href: `${l}/quizzes/reading-light/results?moment=quiz-done&question=2`, moment: 'quiz-done' },
  { number: '18', title: 'Complete the course', role: 'learner', journey: 'Learn', href: `${l}?moment=graded`, moment: 'graded' },

  // Assignment, both roles
  { number: '16', title: 'Submit an assignment', role: 'learner', journey: 'Assignment', href: `${l}/assignments/light-study?moment=drafting`, moment: 'drafting' },
  { number: '29', title: 'Recover a draft offline', role: 'learner', journey: 'Assignment', href: `${l}/assignments/light-study?moment=drafting&offline=1`, moment: 'drafting' },
  { number: '25', title: 'Submission receipt', role: 'learner', journey: 'Assignment', href: `${l}/assignments/light-study?moment=submitted`, moment: 'submitted' },
  { number: '20', title: 'Triage submissions', role: 'instructor', journey: 'Assignment', href: '/teach/submissions?moment=submitted', moment: 'submitted' },
  { number: '21', title: 'Review a submission', role: 'instructor', journey: 'Assignment', href: '/teach/submissions/light-study-maya-chen?moment=submitted', moment: 'submitted' },
  { number: '17', title: 'Revise work', role: 'learner', journey: 'Assignment', href: `${l}/assignments/light-study?moment=revision-requested`, moment: 'revision-requested' },
  { number: '27', title: 'Return a grade', role: 'instructor', journey: 'Assignment', href: '/teach/submissions/light-study-maya-chen?moment=resubmitted', moment: 'resubmitted' },
  { number: '35', title: 'Read a grade', role: 'learner', journey: 'Assignment', href: `${l}/assignments/light-study?moment=graded`, moment: 'graded' },

  // Instructor: teach
  { number: '19', title: 'Manage the roster', role: 'instructor', journey: 'Teach', href: '/teach/people' },
  { number: '28', title: 'Grant an extension', role: 'instructor', journey: 'Teach', href: '/teach/people/alex-rivera/extension' },
  { number: '22', title: 'Gradebook', role: 'instructor', journey: 'Teach', href: '/teach/gradebook?moment=submitted&learner=maya-chen&item=light-study', moment: 'submitted' },
  { number: '23', title: 'Announce a change', role: 'instructor', journey: 'Teach', href: '/teach/announcements/new' },
  { number: '24', title: 'Team access', role: 'instructor', journey: 'Teach', href: '/teach/people/team?member=jules-park' },
]

/** Routes outside the atlas that the workspaces link to. */
export const extraRoutes = [
  '/teach/announcements',
  '/discover',
  '/learning',
  '/assignments',
  '/feedback',
  '/teach/courses/everyday-objects/outline',
]
