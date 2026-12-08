'use client'

import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldLabel } from '@/components/ui/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'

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
    <div className="flex flex-wrap items-end gap-x-8 gap-y-4 rounded-lg bg-muted px-4 py-4">
      <Field className="w-auto">
        <FieldLabel htmlFor="quiz-attempts">Attempts</FieldLabel>
        <Select
          items={attemptItems}
          value={String(attempts)}
          disabled={disabled}
          onValueChange={(next) => onChange({ attempts: Number(next) })}
        >
          <SelectTrigger id="quiz-attempts" className="h-10 w-40 bg-background">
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
      </Field>
      <Field className="w-auto">
        <FieldLabel htmlFor="quiz-pass-mark">Pass mark</FieldLabel>
        <Select
          items={passOptions}
          value={String(Math.min(passMark, questionCount))}
          disabled={disabled}
          onValueChange={(next) => onChange({ passMark: Number(next) })}
        >
          <SelectTrigger id="quiz-pass-mark" className="h-10 w-48 bg-background">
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
      <Label className="h-10 font-normal">
        <Checkbox
          checked={showExplanations}
          disabled={disabled}
          onCheckedChange={(checked) => onChange({ showExplanations: checked === true })}
        />
        Show explanations after submission
      </Label>
    </div>
  )
}
