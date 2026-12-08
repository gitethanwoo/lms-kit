'use client'

import { LockIcon, LockOpenIcon } from 'lucide-react'
import * as React from 'react'

import { PersonAvatar } from '@/components/lms/person-avatar'
import { PageHeader, SplitLayout } from '@/components/shell/page'
import { Button } from '@/components/ui/button'
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { RadioGroup } from '@/components/ui/radio-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { LessonFormat, Person, ReleaseRule } from '@/lms/types'

import { ChoiceCard } from './choice-card'

type Option = { value: string; label: string }

export type AccessLesson = {
  slug: string
  title: string
  format: LessonFormat
  release: ReleaseRule
  completion: 'learner-marks-complete' | 'after-video'
}

export type PreviewLearner = Pick<Person, 'id' | 'name' | 'initials'> & {
  /** Completed item slugs, keyed by "as of" date. */
  completedAsOf: Record<string, string[]>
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
}: {
  label: string
  items: Option[]
  value: string
  onChange: (value: string) => void
}) {
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <Select items={items} value={value} onValueChange={(next) => onChange(String(next))}>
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

/** 08 · Sequence lessons: release and completion rules, previewed for a learner. */
export function AccessRulesForm({
  lessons,
  initialLesson,
  learners,
  dates,
  nav,
}: {
  lessons: AccessLesson[]
  initialLesson: string
  learners: PreviewLearner[]
  dates: Option[]
  nav?: React.ReactNode
}) {
  const [rules, setRules] = React.useState(() =>
    Object.fromEntries(lessons.map((lesson) => [lesson.slug, lesson])),
  )
  const [lessonSlug, setLessonSlug] = React.useState(initialLesson)
  const [learnerId, setLearnerId] = React.useState(learners[0]?.id ?? '')
  const [asOf, setAsOf] = React.useState(dates[0]?.value ?? '')
  const [saved, setSaved] = React.useState(false)

  const lesson = rules[lessonSlug]
  const others = lessons.filter((candidate) => candidate.slug !== lessonSlug)
  const prerequisite = lesson.release.type === 'after' ? lesson.release.lessonSlug : (others[0]?.slug ?? '')
  const learner = learners.find((candidate) => candidate.id === learnerId) ?? learners[0]
  const titleOf = (slug: string) => lessons.find((candidate) => candidate.slug === slug)?.title ?? slug

  function update(next: Partial<AccessLesson>) {
    setSaved(false)
    setRules((current) => ({ ...current, [lessonSlug]: { ...current[lessonSlug], ...next } }))
  }

  const completed = learner?.completedAsOf[asOf] ?? []
  const locked = lesson.release.type === 'after' && !completed.includes(lesson.release.lessonSlug)

  return (
    <>
      <PageHeader
        title="Lesson access"
        status={saved ? <span className="text-sm text-muted-foreground">Rules saved</span> : undefined}
        actions={
          <Button size="lg" onClick={() => setSaved(true)}>
            Save rules
          </Button>
        }
      >
        {nav}
      </PageHeader>

      <SplitLayout
        ratio="main"
        main={
          <FieldGroup className="max-w-xl">
            <SelectField
              label="Lesson"
              items={lessons.map((item) => ({ value: item.slug, label: item.title }))}
              value={lessonSlug}
              onChange={setLessonSlug}
            />
            <FieldSet>
              <FieldLegend variant="label">Release rule</FieldLegend>
              <RadioGroup
                value={lesson.release.type}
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
                <ChoiceCard value="immediately" title="When the course starts" />
                <ChoiceCard value="after" title="After a prerequisite" />
              </RadioGroup>
            </FieldSet>
            {lesson.release.type === 'after' && (
              <SelectField
                label="Prerequisite lesson"
                items={others.map((item) => ({ value: item.slug, label: item.title }))}
                value={prerequisite}
                onChange={(value) => update({ release: { type: 'after', lessonSlug: value } })}
              />
            )}
            <SelectField
              label="Completion rule"
              items={Object.entries(completionLabels)
                .filter(([value]) => value !== 'after-video' || lesson.format === 'video')
                .map(([value, label]) => ({ value, label }))}
              value={lesson.completion}
              onChange={(value) => update({ completion: value as AccessLesson['completion'] })}
            />
          </FieldGroup>
        }
        aside={
          <section aria-labelledby="learner-preview" className="flex flex-col gap-5 rounded-lg bg-muted p-5">
            <h2 id="learner-preview" className="text-base font-semibold">
              Learner preview
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <SelectField
                label="Learner"
                items={learners.map((item) => ({ value: item.id, label: item.name }))}
                value={learnerId}
                onChange={setLearnerId}
              />
              <SelectField label="As of" items={dates} value={asOf} onChange={setAsOf} />
            </div>
            {learner && (
              <div aria-live="polite" className="flex flex-col gap-3 rounded-lg border bg-background p-4">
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
            )}
          </section>
        }
      />
    </>
  )
}
