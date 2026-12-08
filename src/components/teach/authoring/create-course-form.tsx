'use client'

import { InfoIcon } from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'

import { PageActions } from '@/components/shell/page'
import { Button, buttonVariants } from '@/components/ui/button'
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

import { ActionMessage } from './action-message'
import { idle } from './action-state'
import { createCourseAction } from './actions'
import { ChoiceCard } from './choice-card'

/** 02 · Create a course: blank, or a copy of one the instructor already teaches. */
export function CreateCourseForm({ courses }: { courses: { slug: string; title: string }[] }) {
  const [state, action, pending] = React.useActionState(createCourseAction, idle)
  const [start, setStart] = React.useState('blank')
  const [source, setSource] = React.useState(courses[0]?.slug ?? '')

  return (
    <form action={action} className="flex flex-col gap-8">
      <Input type="hidden" name="start" value={start} />
      <Input type="hidden" name="source" value={source} />
      <FieldGroup className="max-w-2xl">
        <Field>
          <FieldLabel htmlFor="course-title">Course title</FieldLabel>
          <Input
            id="course-title"
            name="title"
            required
            maxLength={120}
            placeholder="For example, The Photographic Eye"
            className="h-10"
          />
        </Field>
        <FieldSet>
          <FieldLegend variant="label">Starting point</FieldLegend>
          <RadioGroup
            value={start}
            onValueChange={(value) => setStart(String(value))}
            className="grid gap-3 sm:grid-cols-2"
          >
            <ChoiceCard
              value="blank"
              title="Blank outline"
              description="Start with one empty module."
            />
            <ChoiceCard
              value="duplicate"
              title="Duplicate a course"
              description="Copy lessons and materials."
              disabled={courses.length === 0}
            />
          </RadioGroup>
        </FieldSet>
        {start === 'duplicate' && (
          <Field>
            <FieldLabel>Course to copy</FieldLabel>
            <Select
              items={courses.map((course) => ({ value: course.slug, label: course.title }))}
              value={source}
              onValueChange={(value) => setSource(String(value))}
            >
              <SelectTrigger className="h-10 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {courses.map((course) => (
                  <SelectItem key={course.slug} value={course.slug}>
                    {course.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <InfoIcon aria-hidden className="size-4 shrink-0" />
          A copied course starts as a draft with an empty roster and gradebook. Archived lessons
          aren’t copied.
        </p>
      </FieldGroup>
      <ActionMessage state={state} />
      <PageActions>
        <Link href="/teach/courses" className={buttonVariants({ variant: 'ghost', size: 'lg' })}>
          Cancel
        </Link>
        <Button type="submit" size="lg" disabled={pending}>
          {pending
            ? start === 'duplicate'
              ? 'Copying course…'
              : 'Creating course…'
            : 'Create course'}
        </Button>
      </PageActions>
    </form>
  )
}
