'use client'

import { Checkbox } from '@/components/ui/checkbox'
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const attemptOptions = [1, 2, 3].map((count) => ({
  value: String(count),
  label: count === 1 ? '1 attempt' : `${count} attempts`,
}))

/** Quiz-wide settings: attempts allowed, the pass mark, and when explanations show. */
export function QuizSettings({
  attempts,
  passMark,
  questionCount,
  showExplanations,
  disabled,
  onChange,
}: {
  attempts: number
  passMark: number
  questionCount: number
  showExplanations: boolean
  disabled?: boolean
  onChange: (next: { attempts?: number; passMark?: number; showExplanations?: boolean }) => void
}) {
  const passOptions = Array.from({ length: questionCount + 1 }, (_, count) => ({
    value: String(count),
    label: count === 0 ? 'No pass mark' : `${count} of ${questionCount} correct`,
  }))
  const attemptItems = attemptOptions.some((option) => option.value === String(attempts))
    ? attemptOptions
    : [...attemptOptions, { value: String(attempts), label: `${attempts} attempts` }]

  return (
    <FieldGroup className="max-w-md">
      <Field>
        <FieldLabel htmlFor="quiz-attempts">Attempts</FieldLabel>
        <Select
          items={attemptItems}
          value={String(attempts)}
          disabled={disabled}
          onValueChange={(next) => onChange({ attempts: Number(next) })}
        >
          <SelectTrigger id="quiz-attempts" className="h-9 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {attemptItems.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldDescription>How many times a learner can take the quiz.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor="quiz-pass-mark">Pass mark</FieldLabel>
        <Select
          items={passOptions}
          value={String(Math.min(passMark, questionCount))}
          disabled={disabled}
          onValueChange={(next) => onChange({ passMark: Number(next) })}
        >
          <SelectTrigger id="quiz-pass-mark" className="h-9 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {passOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field orientation="horizontal">
        <Checkbox
          id="quiz-explanations"
          checked={showExplanations}
          disabled={disabled}
          onCheckedChange={(checked) => onChange({ showExplanations: checked === true })}
        />
        <FieldContent>
          <FieldLabel htmlFor="quiz-explanations" className="font-normal">
            Show explanations after submission
          </FieldLabel>
          <FieldDescription>Learners see why each answer is right or wrong.</FieldDescription>
        </FieldContent>
      </Field>
    </FieldGroup>
  )
}
