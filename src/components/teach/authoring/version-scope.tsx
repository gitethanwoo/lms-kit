'use client'

import * as React from 'react'

import { FieldLegend, FieldSet } from '@/components/ui/field'
import { RadioGroup } from '@/components/ui/radio-group'
import { plural } from '@/lms/format'

import { ChoiceCard } from './choice-card'

/** 30 · Which work a new rubric version applies to. Future work only by default. */
export function VersionScope({ existing }: { existing: number }) {
  const [scope, setScope] = React.useState('future')
  return (
    <FieldSet>
      <FieldLegend>Apply the new rubric</FieldLegend>
      <RadioGroup value={scope} onValueChange={(value) => setScope(String(value))} className="gap-3">
        <ChoiceCard
          value="future"
          title="Future submissions"
          description={
            existing > 0
              ? `The ${plural(existing, 'existing submission')} keep their original rubric.`
              : 'No work has been submitted yet.'
          }
        />
        {existing > 0 && (
          <ChoiceCard
            value="all"
            title="All submissions"
            description={`${plural(existing, 'existing submission')} move to the new rubric and need grading again.`}
          />
        )}
      </RadioGroup>
    </FieldSet>
  )
}
