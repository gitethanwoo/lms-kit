import { PersonAvatar } from '@/components/lms/person-avatar'
import { formatDayTime } from '@/lms/format'
import type { Attempt, Person } from '@/lms/types'

export type ThreadEntry = {
  id: string
  author: Pick<Person, 'name' | 'initials'>
  at: string
  /** What happened alongside the words: "Handed in attempt 1", "Asked for a revision". */
  event?: string
  text?: string
}

/**
 * The conversation around one learner's work: notes they sent with each
 * attempt and the feedback that came back, oldest first.
 */
export function FeedbackThread({
  entries,
  empty,
}: {
  entries: ThreadEntry[]
  empty?: React.ReactNode
}) {
  if (entries.length === 0) {
    return empty ? <p className="text-sm text-muted-foreground">{empty}</p> : null
  }
  return (
    <ol className="flex flex-col gap-5">
      {entries.map((entry) => (
        <li key={entry.id} className="flex gap-3">
          <PersonAvatar person={entry.author} size="sm" className="mt-0.5" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
              <span className="font-medium">{entry.author.name}</span>
              <span className="text-xs text-muted-foreground">{formatDayTime(entry.at)}</span>
            </p>
            {entry.event && <p className="text-xs text-muted-foreground">{entry.event}</p>}
            {entry.text && <p className="text-sm leading-relaxed">{entry.text}</p>}
          </div>
        </li>
      ))}
    </ol>
  )
}

/** Thread entries from a submission's attempts: each note, then each review. */
export function threadFromAttempts(
  attempts: Attempt[],
  people: {
    learner: Pick<Person, 'name' | 'initials'>
    reviewer: (id: string) => Pick<Person, 'name' | 'initials'>
  },
): ThreadEntry[] {
  return attempts.flatMap((attempt) => {
    const entries: ThreadEntry[] = [
      {
        id: `attempt-${attempt.number}`,
        author: people.learner,
        at: attempt.submittedAt,
        event: attempt.number === 1 ? 'Handed in' : `Handed in attempt ${attempt.number}`,
        text: attempt.note || undefined,
      },
    ]
    if (attempt.review) {
      entries.push({
        id: `review-${attempt.number}`,
        author: people.reviewer(attempt.review.reviewerId),
        at: attempt.review.at,
        event:
          attempt.review.outcome === 'graded' ? 'Returned with a grade' : 'Asked for a revision',
        text: attempt.review.feedback || undefined,
      })
    }
    return entries
  })
}
