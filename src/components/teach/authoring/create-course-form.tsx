'use client'

import { InfoIcon } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import * as React from 'react'

import { PageActions } from '@/components/shell/page'
import { Button, buttonVariants } from '@/components/ui/button'
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { RadioGroup } from '@/components/ui/radio-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

import { ChoiceCard } from './choice-card'

export function CreateCourseForm({
  courses,
  defaultTitle,
  next,
}: {
  courses: { slug: string; title: string }[]
  defaultTitle: string
  /** Where "Create course" goes until creation is wired to Payload. */
  next: string
}) {
  const router = useRouter()
  const [start, setStart] = React.useState('blank')
  const [source, setSource] = React.useState(courses[0]?.slug ?? '')

  return (
    <form
      className="flex flex-col gap-8"
      onSubmit={(event) => {
        event.preventDefault()
        router.push(next)
      }}
    >
      <FieldGroup className="max-w-2xl">
        <Field>
          <FieldLabel htmlFor="course-title">Course title</FieldLabel>
          <Input id="course-title" name="title" defaultValue={defaultTitle} required className="h-10" />
        </Field>
        <FieldSet>
          <FieldLegend variant="label">Starting point</FieldLegend>
          <RadioGroup
            value={start}
            onValueChange={(value) => setStart(String(value))}
            className="grid gap-3 sm:grid-cols-2"
          >
            <ChoiceCard value="blank" title="Blank outline" description="Start with one empty module." />
            <ChoiceCard value="duplicate" title="Duplicate a course" description="Copy lessons and materials." />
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
          A copied course starts with an empty roster and gradebook.
        </p>
      </FieldGroup>
      <PageActions>
        <Link href="/teach/courses" className={buttonVariants({ variant: 'ghost', size: 'lg' })}>
          Cancel
        </Link>
        <Button type="submit" size="lg">
          Create course
        </Button>
      </PageActions>
    </form>
  )
}
