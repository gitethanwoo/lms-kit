import { List } from '@/components/lms/list'
import { Section } from '@/components/shell/page'
import { plural } from '@/lms/format'
import { rubricTotal } from '@/lms/queries'
import type { Review } from '@/lms/types'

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
      <List as="dl">
        {criteria.map((criterion) => (
          <div key={criterion.id} className="flex items-baseline justify-between gap-4 px-4 py-3">
            <dt>{criterion.title}</dt>
            <dd className="tabular-nums text-muted-foreground">
              {scored
                ? `${review.scores[criterion.id] ?? '—'} / ${criterion.points}`
                : plural(criterion.points, 'point')}
            </dd>
          </div>
        ))}
        {scored && (
          <div className="flex items-baseline justify-between gap-4 bg-muted/50 px-4 py-3 font-semibold">
            <dt>Total</dt>
            <dd className="tabular-nums">
              {Object.values(review.scores).reduce((sum, value) => sum + value, 0)} / {total}
            </dd>
          </div>
        )}
      </List>
    </Section>
  )
}
