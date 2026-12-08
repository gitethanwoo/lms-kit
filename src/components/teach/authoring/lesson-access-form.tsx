'use client'

import { LockIcon, LockOpenIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import * as React from 'react'
import { toast } from 'sonner'

import { Notice } from '@/components/lms/notice'
import { PersonAvatar } from '@/components/lms/person-avatar'
import { Button } from '@/components/ui/button'
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { RadioGroup } from '@/components/ui/radio-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { completionRuleLabels } from '@/lms/format'
import type { LessonFormat, Person, ReleaseRule } from '@/lms/types'

import { idle } from './action-state'
import { saveAccessRulesAction } from './actions'
import { ChoiceCard } from './choice-card'

export type AccessLesson = {
  id: string
  slug: string
  title: string
  format: LessonFormat
  release: ReleaseRule
  completion: Completion
}

type Completion = keyof typeof completionRuleLabels

export type PreviewLearner = Pick<Person, 'id' | 'name' | 'initials'> & {
  /** Item slugs the learner has completed so far. */
  completed: string[]
}

function SelectField({
  label,
  items,
  value,
  onChange,
  disabled,
}: {
  label: string
  items: { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}) {
  const id = React.useId()
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select
        items={items}
        value={value}
        disabled={disabled}
        onValueChange={(next) => onChange(String(next))}
      >
        <SelectTrigger id={id} className="h-9 w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

/**
 * One lesson's release and completion rules, with a preview of what a
 * learner would see now. Saving stores the rules on the lesson's draft.
 */
export function LessonAccessForm({
  courseSlug,
  lesson: saved,
  others,
  learners,
  canEdit,
  closeHref,
}: {
  courseSlug: string
  lesson: AccessLesson
  /** The other lessons, which can be prerequisites. */
  others: Pick<AccessLesson, 'id' | 'slug' | 'title'>[]
  learners: PreviewLearner[]
  canEdit: boolean
  closeHref: string
}) {
  const router = useRouter()
  const [release, setRelease] = React.useState<ReleaseRule>(saved.release)
  const [completion, setCompletion] = React.useState<Completion>(saved.completion)
  const [learnerId, setLearnerId] = React.useState(learners[0]?.id ?? '')
  const [state, action, pending] = React.useActionState(saveAccessRulesAction, idle)

  React.useEffect(() => {
    if (!state.message) return
    toast.success(`Saved rules for ${saved.title}`)
    router.push(closeHref, { scroll: false })
  }, [state, saved.title, closeHref, router])

  const prerequisite = release.type === 'after' ? release.lessonSlug : (others[0]?.slug ?? '')
  const titleOf = (slug: string) => others.find((item) => item.slug === slug)?.title ?? slug
  const changed =
    JSON.stringify([release, completion]) !== JSON.stringify([saved.release, saved.completion])
  const payload = JSON.stringify([
    {
      lessonId: saved.id,
      release:
        release.type === 'after'
          ? { rule: 'after', after: others.find((item) => item.slug === release.lessonSlug)?.id }
          : { rule: 'immediately' },
      completion,
    },
  ])

  const learner = learners.find((item) => item.id === learnerId) ?? learners[0]
  const locked =
    release.type === 'after' && !(learner?.completed ?? []).includes(release.lessonSlug)

  return (
    <form action={action} className="flex flex-1 flex-col gap-6">
      <Input type="hidden" name="course" value={courseSlug} />
      <Input type="hidden" name="rules" value={payload} />

      <FieldGroup>
        <FieldSet disabled={!canEdit}>
          <FieldLegend variant="label">Unlocks</FieldLegend>
          <RadioGroup
            value={release.type}
            disabled={!canEdit}
            onValueChange={(value) =>
              setRelease(
                value === 'after' && prerequisite
                  ? { type: 'after', lessonSlug: prerequisite }
                  : { type: 'immediately' },
              )
            }
            className="gap-3"
          >
            <ChoiceCard value="immediately" title="When the course starts" disabled={!canEdit} />
            <ChoiceCard
              value="after"
              title="After another lesson is done"
              disabled={!canEdit || others.length === 0}
              description={others.length === 0 ? 'Add another lesson first.' : undefined}
            />
          </RadioGroup>
        </FieldSet>
        {release.type === 'after' && (
          <SelectField
            label="Lesson to finish first"
            items={others.map((item) => ({ value: item.slug, label: item.title }))}
            value={prerequisite}
            disabled={!canEdit}
            onChange={(value) => setRelease({ type: 'after', lessonSlug: value })}
          />
        )}
        <SelectField
          label="Counts as done when"
          items={Object.entries(completionRuleLabels)
            .filter(([value]) => value !== 'after-video' || saved.format === 'video')
            .map(([value, label]) => ({ value, label }))}
          value={completion}
          disabled={!canEdit}
          onChange={(value) => setCompletion(value as Completion)}
        />
      </FieldGroup>

      <section aria-labelledby="learner-preview" className="flex flex-col gap-3 border-t pt-5">
        <h3 id="learner-preview" className="text-sm font-medium">
          Preview for a learner
        </h3>
        {learner ? (
          <div className="flex flex-col gap-3 rounded-lg bg-muted p-3">
            <Select
              items={learners.map((item) => ({ value: item.id, label: item.name }))}
              value={learner.id}
              onValueChange={(value) => setLearnerId(String(value))}
            >
              <SelectTrigger aria-label="Learner" className="h-9 w-full bg-background">
                <span className="flex items-center gap-2">
                  <PersonAvatar person={learner} size="sm" />
                  <SelectValue />
                </span>
              </SelectTrigger>
              <SelectContent>
                {learners.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div aria-live="polite" className="flex flex-col gap-1 px-1">
              <p className="flex items-center gap-2 text-sm font-medium">
                {locked ? (
                  <LockIcon aria-hidden className="size-4" />
                ) : (
                  <LockOpenIcon aria-hidden className="size-4" />
                )}
                {locked ? 'Locked for now' : 'Open now'}
              </p>
              <p className="text-sm text-muted-foreground">
                {release.type === 'after'
                  ? locked
                    ? `${learner.name.split(' ')[0]} hasn’t finished ${titleOf(release.lessonSlug)} yet.`
                    : `${learner.name.split(' ')[0]} has finished ${titleOf(release.lessonSlug)}.`
                  : 'Open from the start of the course.'}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            No one is enrolled yet. The preview appears once learners join.
          </p>
        )}
      </section>

      {state.error && <Notice live tone="warning" title={state.error} />}

      <div className="mt-auto flex justify-end gap-2 border-t pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push(closeHref, { scroll: false })}
        >
          Cancel
        </Button>
        {canEdit && (
          <Button type="submit" disabled={pending || !changed}>
            {pending ? 'Saving…' : 'Save rules'}
          </Button>
        )}
      </div>
    </form>
  )
}
