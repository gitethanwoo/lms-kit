import { defaultMoment, type Moment } from './demo/moments'
import type { DemoPerson } from './demo/people'

/**
 * Every screen in the flow atlas and the route that renders it. The screen
 * index (/screens) and the screens smoke test read this list.
 *
 * Each screen opens through `/demo`, which puts the demo at `moment`, signs in
 * as `as`, then follows `href`. Hrefs name demo people and records by token
 * (see `./demo/paths`).
 */
export type Journey = 'Build a course' | 'Change published work' | 'Learn' | 'Assignment' | 'Teach'

export type Screen = {
  number: string
  title: string
  role: 'instructor' | 'learner'
  journey: Journey
  href: string
  as: DemoPerson | 'visitor'
  /** Where Maya is. Defaults to `submitted`, when work waits in the queue. */
  moment?: Moment
}

const c = '/teach/courses/photographic-eye'
const l = '/learning/photographic-eye'

export const screens: Screen[] = [
  // Instructor: build a course
  {
    number: '01',
    title: 'Resume work',
    role: 'instructor',
    journey: 'Build a course',
    as: 'nora',
    href: '/teach/courses?view=drafts',
  },
  {
    number: '02',
    title: 'Create a course',
    role: 'instructor',
    journey: 'Build a course',
    as: 'nora',
    href: '/teach/courses/new',
  },
  {
    number: '03',
    title: 'Plan the outline',
    role: 'instructor',
    journey: 'Build a course',
    as: 'nora',
    href: `${c}/outline`,
  },
  {
    number: '04',
    title: 'Edit the course page',
    role: 'instructor',
    journey: 'Build a course',
    as: 'nora',
    href: `${c}/landing`,
  },
  {
    number: '05',
    title: 'Compose a lesson',
    role: 'instructor',
    journey: 'Build a course',
    as: 'nora',
    href: `${c}/lessons/finding-light`,
  },
  {
    number: '07',
    title: 'Define an assignment',
    role: 'instructor',
    journey: 'Build a course',
    as: 'nora',
    href: `${c}/assignments/light-study`,
  },
  {
    number: '34',
    title: 'Build a quiz',
    role: 'instructor',
    journey: 'Build a course',
    as: 'nora',
    href: `${c}/quizzes/reading-light`,
  },
  {
    number: '08',
    title: 'Sequence lessons',
    role: 'instructor',
    journey: 'Build a course',
    as: 'nora',
    href: `${c}/access?lesson=working-with-shadow`,
  },

  // Instructor: change published work
  {
    number: '06',
    title: 'Replace media',
    role: 'instructor',
    journey: 'Change published work',
    as: 'nora',
    href: `${c}/lessons/finding-light/replace?file=:file:Light%20journal.pdf&state=interrupted`,
  },
  {
    number: '09',
    title: 'Review and publish',
    role: 'instructor',
    journey: 'Change published work',
    as: 'nora',
    href: `${c}/lessons/finding-light/review`,
  },
  {
    number: '31',
    title: 'Resolve a conflict',
    role: 'instructor',
    journey: 'Change published work',
    as: 'nora',
    href: `${c}/lessons/finding-light/resolve`,
  },
  {
    number: '33',
    title: 'Restore a version',
    role: 'instructor',
    journey: 'Change published work',
    as: 'nora',
    href: `${c}/lessons/finding-light/history?revision=:revision:Worksheet%20update`,
  },
  {
    number: '30',
    title: 'Version an assignment',
    role: 'instructor',
    journey: 'Change published work',
    as: 'nora',
    href: `${c}/assignments/light-study/update`,
  },
  {
    number: '10',
    title: 'Archive a lesson',
    role: 'instructor',
    journey: 'Change published work',
    as: 'nora',
    href: `${c}/lessons/working-with-shadow/archive`,
  },
  {
    number: '32',
    title: 'Follow an old link',
    role: 'learner',
    journey: 'Change published work',
    as: 'maya',
    href: `${l}/lessons/working-with-shadow`,
    moment: 'lesson-archived',
  },

  // Learner
  {
    number: '11',
    title: 'Discover a course',
    role: 'learner',
    journey: 'Learn',
    as: 'visitor',
    href: '/discover/photographic-eye',
  },
  {
    number: '12',
    title: 'Enroll and start',
    role: 'learner',
    journey: 'Learn',
    as: 'maya',
    href: `${l}?welcome=1`,
    moment: 'enrolled',
  },
  {
    number: '13',
    title: 'Find the next task',
    role: 'learner',
    journey: 'Learn',
    as: 'maya',
    href: '/learning',
    moment: 'watching',
  },
  {
    number: '14',
    title: 'Resume a lesson',
    role: 'learner',
    journey: 'Learn',
    as: 'maya',
    href: `${l}/lessons/finding-light`,
    moment: 'watching',
  },
  {
    number: '15',
    title: 'Take a quiz',
    role: 'learner',
    journey: 'Learn',
    as: 'maya',
    href: `${l}/quizzes/reading-light?restored=1`,
    moment: 'quiz',
  },
  {
    number: '26',
    title: 'Quiz results',
    role: 'learner',
    journey: 'Learn',
    as: 'maya',
    href: `${l}/quizzes/reading-light/results?question=2`,
    moment: 'quiz-done',
  },
  {
    number: '18',
    title: 'Complete the course',
    role: 'learner',
    journey: 'Learn',
    as: 'maya',
    href: l,
    moment: 'graded',
  },

  // Assignment, both roles
  {
    number: '16',
    title: 'Submit an assignment',
    role: 'learner',
    journey: 'Assignment',
    as: 'maya',
    href: `${l}/assignments/light-study`,
    moment: 'drafting',
  },
  {
    number: '29',
    title: 'Recover a draft offline',
    role: 'learner',
    journey: 'Assignment',
    as: 'maya',
    href: `${l}/assignments/light-study?offline=1`,
    moment: 'drafting',
  },
  {
    number: '25',
    title: 'Submission receipt',
    role: 'learner',
    journey: 'Assignment',
    as: 'maya',
    href: `${l}/assignments/light-study`,
    moment: 'submitted',
  },
  {
    number: '20',
    title: 'Triage submissions',
    role: 'instructor',
    journey: 'Assignment',
    as: 'nora',
    href: '/teach/submissions',
    moment: 'submitted',
  },
  {
    number: '21',
    title: 'Review a submission',
    role: 'instructor',
    journey: 'Assignment',
    as: 'nora',
    href: '/teach/submissions/:submission:maya',
    moment: 'submitted',
  },
  {
    number: '17',
    title: 'Revise work',
    role: 'learner',
    journey: 'Assignment',
    as: 'maya',
    href: `${l}/assignments/light-study`,
    moment: 'revision-requested',
  },
  {
    number: '27',
    title: 'Return a grade',
    role: 'instructor',
    journey: 'Assignment',
    as: 'nora',
    href: '/teach/submissions/:submission:maya',
    moment: 'resubmitted',
  },
  {
    number: '35',
    title: 'Read a grade',
    role: 'learner',
    journey: 'Assignment',
    as: 'maya',
    href: `${l}/assignments/light-study`,
    moment: 'graded',
  },

  // Instructor: teach
  {
    number: '19',
    title: 'Manage the roster',
    role: 'instructor',
    journey: 'Teach',
    as: 'nora',
    href: '/teach/people',
  },
  {
    number: '28',
    title: 'Grant an extension',
    role: 'instructor',
    journey: 'Teach',
    as: 'nora',
    href: '/teach/people/:alex/extension',
    moment: 'submitted',
  },
  {
    number: '22',
    title: 'Gradebook',
    role: 'instructor',
    journey: 'Teach',
    as: 'nora',
    href: '/teach/gradebook?learner=:maya&item=light-study',
    moment: 'submitted',
  },
  {
    number: '23',
    title: 'Announce a change',
    role: 'instructor',
    journey: 'Teach',
    as: 'nora',
    href: '/teach/announcements/new',
  },
  {
    number: '24',
    title: 'Team access',
    role: 'instructor',
    journey: 'Teach',
    as: 'nora',
    href: '/teach/people/team?member=:jules',
  },
]

/** The `/demo` link that opens a screen in its state. */
export function screenLink(screen: Pick<Screen, 'href' | 'as' | 'moment'>) {
  const params = new URLSearchParams({
    moment: screen.moment ?? defaultMoment,
    as: screen.as,
    to: screen.href,
  })
  return `/demo?${params.toString()}`
}

/** Routes outside the atlas that the workspaces link to, and who opens them. */
export const extraRoutes: { href: string; as: DemoPerson | 'visitor' }[] = [
  { href: '/teach/announcements', as: 'nora' },
  { href: '/teach/courses/everyday-objects/outline', as: 'nora' },
  { href: '/discover', as: 'visitor' },
  { href: '/learning', as: 'maya' },
  { href: '/assignments', as: 'maya' },
  { href: '/feedback', as: 'maya' },
]
