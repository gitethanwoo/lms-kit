import { findPerson, learnerItems, lockReason, outlineItems, type PlacedItem } from '@/lms/queries'
import type { Course, LearnerProgress, OutlineItem, Person, QuizQuestion } from '@/lms/types'

/** Learner-side helpers built on the shared queries. */

export function itemHref(courseSlug: string, item: Pick<OutlineItem, 'kind' | 'slug'>) {
  const base = `/learning/${courseSlug}`
  if (item.kind === 'quiz') return `${base}/quizzes/${item.slug}`
  if (item.kind === 'assignment') return `${base}/assignments/${item.slug}`
  return `${base}/lessons/${item.slug}`
}

export function openLabel(item: Pick<OutlineItem, 'kind'>) {
  if (item.kind === 'quiz') return 'Open quiz'
  if (item.kind === 'assignment') return 'Open assignment'
  return 'Open lesson'
}

/** The course's instructor, or a stand-in when the account is gone. */
export async function instructorOf(course: Course): Promise<Person> {
  return (
    (await findPerson(course.instructorId)) ?? {
      id: '',
      name: 'Your instructor',
      firstName: 'your instructor',
      initials: '?',
    }
  )
}

/** A person's name, or a neutral word when the account is gone. */
export async function nameOf(personId: string) {
  return (await findPerson(personId))?.name ?? 'Your instructor'
}

export type ItemProgress = 'completed' | 'current' | 'locked' | 'open'

export function itemProgress(
  course: Course,
  item: OutlineItem,
  progress: LearnerProgress,
): ItemProgress {
  if (progress.completed.includes(item.slug)) return 'completed'
  if (progress.current?.slug === item.slug) return 'current'
  if (lockReason(course, item, progress)) return 'locked'
  return 'open'
}

/** The next item a learner can see after `slug`, archived items skipped. */
export function nextLearnerItem(course: Course, slug: string): PlacedItem | undefined {
  const all = outlineItems(course)
  const index = all.findIndex((item) => item.slug === slug)
  return all.slice(index + 1).find((item) => item.state === 'published')
}

/** Where the learner is: the current item, else the first item they haven't completed. */
export function currentItem(course: Course, progress: LearnerProgress) {
  const items = learnerItems(course)
  const current = progress.current && items.find((item) => item.slug === progress.current?.slug)
  return current ?? items.find((item) => !progress.completed.includes(item.slug))
}

/** A quiz question as the learner sees it while answering: no answer key, no explanation. */
export type OpenQuestion = Omit<QuizQuestion, 'correct' | 'explanation'>

export function openQuestions(questions: QuizQuestion[]): OpenQuestion[] {
  return questions.map(({ id, label, prompt, image, choices }) => ({
    id,
    label,
    prompt,
    image,
    choices,
  }))
}
