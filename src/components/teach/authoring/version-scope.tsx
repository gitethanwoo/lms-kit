'use client'

import * as React from 'react'

import { FieldLegend, FieldSet } from '@/components/ui/field'
import { RadioGroup } from '@/components/ui/radio-group'
import { plural } from '@/lms/format'

import { ChoiceCard } from './choice-card'

/**
 * 30 · Which work a new rubric version applies to. Folio keeps one rubric per
 * assignment and grades refer to its criteria, so the new version applies to
 * everything graded from now on; returned grades can't be reopened yet.
 */
export function VersionScope({
  work,
  nextVersion,
}: {
  work: { attempts: number; graded: number; waiting: number }
  nextVersion: number
}) {
  const [scope, setScope] = React.useState('future')
  return (
    <FieldSet>
      <FieldLegend>Apply the new rubric</FieldLegend>
      <RadioGroup
        value={scope}
        onValueChange={(value) => setScope(String(value))}
        className="gap-3"
      >
        <ChoiceCard
          value="future"
          title="Work graded from now on"
          description={
            work.attempts === 0
              ? 'No work has been submitted yet.'
              : [
                  work.graded > 0 && `${plural(work.graded, 'returned grade')} keep their scores.`,
                  work.waiting > 0 &&
                    `${plural(work.waiting, 'submission')} waiting for review will be graded with version ${nextVersion}.`,
                ]
                  .filter(Boolean)
                  .join(' ') || `Work graded from now on uses version ${nextVersion}.`
          }
        />
        {work.graded > 0 && (
          <ChoiceCard
            value="all"
            disabled
            title="Regrade returned work"
            description="Not available yet. Returned grades can’t be reopened, so they keep the scores they were given."
          />
        )}
      </RadioGroup>
    </FieldSet>
  )
}
