'use client'

import { LockIcon, LockOpenIcon } from 'lucide-react'
import * as React from 'react'

import { PersonAvatar } from '@/components/lms/person-avatar'
import { SplitLayout } from '@/components/shell/page'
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
import type { LessonFormat, Person, ReleaseRule } from '@/lms/types'

import { ActionMessage } from './action-message'
import { idle } from './action-state'
import { saveAccessRulesAction } from './actions'
import { ChoiceCard } from './choice-card'
import { EditorHeader } from './editor-header'

type Option = { value: string; label: string }

export type AccessLesson = {
  id: string
  slug: string
  title: string
  format: LessonFormat
  release: ReleaseRule
  completion: 'learner-marks-complete' | 'after-video'
}

export type PreviewLearner = Pick<Person, 'id' | 'name' | 'initials'> & {
  /** Item slugs the learner has completed so far. */
  completed: string[]
}

const completionLabels = {
  'learner-marks-complete': 'Learner marks lesson complete',
  'after-video': 'After watching the video',
} as const

function SelectField({
  label,
  items,
  value,
  onChange,
  disabled,
}: {
  label: string
  items: Option[]
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}) {
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <Select
        items={items}
        value={value}
        disabled={disabled}
        onValueChange={(next) => onChange(String(next))}
      >
        <SelectTrigger className="h-10 w-full">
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

const same = (a: AccessLesson, b: AccessLesson) =>
  JSON.stringify([a.release, a.completion]) === JSON.stringify([b.release, b.completion])

/**
 * 08 · Sequence lessons: release and completion rules, previewed for a
 * learner as of now. Rules save as lesson drafts; learners get them when each
 * lesson is published.
 */
export function AccessRulesForm({
  courseSlug,
  lessons,
  version,
  initialLesson,
  learners,
  canEdit,
  title,
  state: courseState,
  nav,
  notice,
}: {
  courseSlug: string
  lessons: AccessLesson[]
  /** Changes whenever the saved rules change; the form then starts over from them. */
  version: string
  initialLesson: string
  learners: PreviewLearner[]
  canEdit: boolean
  /** The course's title and status badge, for the editor header. */
  title: string
  state?: React.ReactNode
  nav?: React.ReactNode
  notice?: React.ReactNode
}) {
  const start = () => Object.fromEntries(lessons.map((lesson) => [lesson.slug, lesson]))
  const [rules, setRules] = React.useState(start)
  const [shown, setShown] = React.useState(version)
  if (shown !== version) {
    setShown(version)
    setRules(start())
  }
  const [lessonSlug, setLessonSlug] = React.useState(initialLesson)
  const [learnerId, setLearnerId] = React.useState(learners[0]?.id ?? '')
  const [state, action, pending] = React.useActionState(saveAccessRulesAction, idle)

  const lesson = rules[lessonSlug] ?? rules[initialLesson] ?? Object.values(rules)[0]
  const others = lessons.filter((candidate) => candidate.slug !== lesson.slug)
  const prerequisite =
    lesson.release.type === 'after' ? lesson.release.lessonSlug : (others[0]?.slug ?? '')
  const learner = learners.find((candidate) => candidate.id === learnerId) ?? learners[0]
  const titleOf = (slug: string) =>
    lessons.find((candidate) => candidate.slug === slug)?.title ?? slug
  const idOf = (slug: string) => lessons.find((candidate) => candidate.slug === slug)?.id ?? ''

  const changed = lessons.filter((saved) => rules[saved.slug] && !same(saved, rules[saved.slug]))
  const payload = JSON.stringify(
    changed.map((saved) => {
      const rule = rules[saved.slug]
      return {
        lessonId: rule.id,
        release:
          rule.release.type === 'after'
            ? { rule: 'after', after: idOf(rule.release.lessonSlug) }
            : { rule: 'immediately' },
        completion: rule.completion,
      }
    }),
  )

  function update(next: Partial<AccessLesson>) {
    setRules((current) => ({ ...current, [lesson.slug]: { ...current[lesson.slug], ...next } }))
  }

  const completed = learner?.completed ?? []
  const locked = lesson.release.type === 'after' && !completed.includes(lesson.release.lessonSlug)

  return (
    <form action={action} className="flex flex-col gap-6">
      <Input type="hidden" name="course" value={courseSlug} />
      <Input type="hidden" name="rules" value={payload} />
      <EditorHeader
        title={title}
        state={courseState}
        meta={
          changed.length > 0
            ? `Unsaved changes to ${changed.map((item) => item.title).join(', ')}`
            : undefined
        }
        tabs={nav}
        previewHref={`/discover/${courseSlug}`}
        actions={
          canEdit && (
            <Button type="submit" size="lg" disabled={pending || changed.length === 0}>
              {pending ? 'Saving…' : 'Save rules'}
            </Button>
          )
        }
      />
      {notice}
      <ActionMessage state={state} pending={pending} />

      <SplitLayout
        ratio="main"
        main={
          <FieldGroup className="max-w-xl">
            <SelectField
              label="Lesson"
              items={lessons.map((item) => ({ value: item.slug, label: item.title }))}
              value={lesson.slug}
              onChange={setLessonSlug}
            />
            <FieldSet disabled={!canEdit}>
              <FieldLegend variant="label">Release rule</FieldLegend>
              <RadioGroup
                value={lesson.release.type}
                disabled={!canEdit}
                onValueChange={(value) =>
                  update({
                    release:
                      value === 'after' && prerequisite
                        ? { type: 'after', lessonSlug: prerequisite }
                        : { type: 'immediately' },
                  })
                }
                className="gap-3"
              >
                <ChoiceCard
                  value="immediately"
                  title="When the course starts"
                  disabled={!canEdit}
                />
                <ChoiceCard
                  value="after"
                  title="After a prerequisite"
                  disabled={!canEdit || others.length === 0}
                  description={others.length === 0 ? 'Add another lesson first.' : undefined}
                />
              </RadioGroup>
            </FieldSet>
            {lesson.release.type === 'after' && (
              <SelectField
                label="Prerequisite lesson"
                items={others.map((item) => ({ value: item.slug, label: item.title }))}
                value={prerequisite}
                disabled={!canEdit}
                onChange={(value) => update({ release: { type: 'after', lessonSlug: value } })}
              />
            )}
            <SelectField
              label="Completion rule"
              items={Object.entries(completionLabels)
                .filter(([value]) => value !== 'after-video' || lesson.format === 'video')
                .map(([value, label]) => ({ value, label }))}
              value={lesson.completion}
              disabled={!canEdit}
              onChange={(value) => update({ completion: value as AccessLesson['completion'] })}
            />
            <p className="text-sm text-muted-foreground">
              Rules are saved with each lesson’s draft. Learners get them when the lesson is
              published.
            </p>
          </FieldGroup>
        }
        aside={
          <section
            aria-labelledby="learner-preview"
            className="flex flex-col gap-5 rounded-lg bg-muted p-5"
          >
            <h2 id="learner-preview" className="text-base font-semibold">
              Learner preview
            </h2>
            {learner ? (
              <>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  <SelectField
                    label="Learner"
                    items={learners.map((item) => ({ value: item.id, label: item.name }))}
                    value={learner.id}
                    onChange={setLearnerId}
                  />
                  <Field>
                    <FieldLabel>As of</FieldLabel>
                    <p className="flex h-10 items-center text-sm">Now, with these rules</p>
                  </Field>
                </div>
                <div
                  aria-live="polite"
                  className="flex flex-col gap-3 rounded-lg border bg-background p-4"
                >
                  <span className="flex items-center gap-2 text-sm text-muted-foreground">
                    <PersonAvatar person={learner} size="sm" />
                    {learner.name}
                  </span>
                  <p className="flex items-center gap-2 font-medium">
                    {locked ? (
                      <LockIcon aria-hidden className="size-4" />
                    ) : (
                      <LockOpenIcon aria-hidden className="size-4" />
                    )}
                    {lesson.title} is {locked ? 'locked' : 'open'}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {lesson.release.type === 'after'
                      ? locked
                        ? `Complete ${titleOf(lesson.release.lessonSlug)} to unlock this lesson.`
                        : `${titleOf(lesson.release.lessonSlug)} is complete.`
                      : 'Available from the start of the course.'}
                  </p>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                No one is enrolled yet. The preview appears once learners join.
              </p>
            )}
          </section>
        }
      />
    </form>
  )
}
