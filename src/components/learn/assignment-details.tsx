import { Section } from '@/components/shell/page'
import { formatDayTime, plural } from '@/lms/format'
import { currentRubric, rubricTotal } from '@/lms/queries'
import type { Assignment, Review } from '@/lms/types'

/** Due date, requirements and rubric: the side panel of the learner's assignment views. */
export function AssignmentDetails({
  assignment,
  extendedTo,
}: {
  assignment: Assignment
  extendedTo?: string
}) {
  const rubric = currentRubric(assignment)
  const due = extendedTo ?? assignment.dueAt
  return (
    <div className="flex flex-col gap-8">
      <Section title="Assignment details">
        <ul className="flex flex-col gap-1.5">
          <li>
            {due ? `Due ${formatDayTime(due)}` : 'No due date'}
            {extendedTo && <span className="text-muted-foreground"> (extended)</span>}
          </li>
          <li>Submit {assignment.requirement.toLowerCase()}</li>
          <li className="text-muted-foreground">{assignment.accepts}</li>
        </ul>
      </Section>
      <RubricList criteria={rubric.criteria} />
    </div>
  )
}

/** Rubric rows; with a review it shows the scores and a total. */
export function RubricList({
  criteria,
  review,
}: {
  criteria: { id: string; title: string; points: number }[]
  review?: Review
}) {
  const total = rubricTotal(criteria)
  const scored = review?.outcome === 'graded'
  return (
    <Section title="Rubric" description={scored ? undefined : `${plural(total, 'point')} in total`}>
      <dl className="flex flex-col divide-y border-y">
        {criteria.map((criterion) => (
          <div key={criterion.id} className="flex items-baseline justify-between gap-4 py-3">
            <dt>{criterion.title}</dt>
            <dd className="tabular-nums text-muted-foreground">
              {scored
                ? `${review.scores[criterion.id] ?? '—'} / ${criterion.points}`
                : plural(criterion.points, 'point')}
            </dd>
          </div>
        ))}
        {scored && (
          <div className="flex items-baseline justify-between gap-4 py-3 font-semibold">
            <dt>Total</dt>
            <dd className="tabular-nums">
              {Object.values(review.scores).reduce((sum, value) => sum + value, 0)} / {total}
            </dd>
          </div>
        )}
      </dl>
    </Section>
  )
}
