'use client'

import { ImagePlusIcon, PlusIcon, XIcon } from 'lucide-react'
import * as React from 'react'
import Image from 'next/image'

import { Photo, PhotoPlaceholder } from '@/components/lms/photo'
import { PublishStateBadge } from '@/components/lms/status-badge'
import { SplitLayout } from '@/components/shell/page'
import { Button } from '@/components/ui/button'
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { formatDateTime } from '@/lms/format'
import type { ImageAsset } from '@/lms/types'

import { ActionMessage } from './action-message'
import { idle } from './action-state'
import { saveCoursePageAction } from './actions'
import { EditorHeader } from './editor-header'

type Audience = 'visitor' | 'enrolled'

type Values = { title: string; summary: string; outcomes: string[]; prerequisite: string }

/** 04 · Edit the course page, with a live learner-facing preview. */
export function CoursePageEditor({
  courseSlug,
  version,
  initial,
  course,
  instructorName,
  cover,
  canEdit,
  canPublish,
  nav,
  notice,
}: {
  courseSlug: string
  /** Changes whenever the saved course changes; the form then starts over from it. */
  version: string
  initial: Values
  course: { title: string; state: 'draft' | 'published'; hasDraft?: boolean; updatedAt: string }
  instructorName: string
  cover?: ImageAsset
  canEdit: boolean
  canPublish: boolean
  nav?: React.ReactNode
  notice?: React.ReactNode
}) {
  const start = React.useCallback(
    (): Values => ({ ...initial, outcomes: initial.outcomes.length ? initial.outcomes : [''] }),
    [initial],
  )
  const [values, setValues] = React.useState(start)
  const [shown, setShown] = React.useState(version)
  const [coverFile, setCoverFile] = React.useState<File | null>(null)
  const [removeCover, setRemoveCover] = React.useState(false)
  const [audience, setAudience] = React.useState<Audience>('visitor')
  const [state, action, pending] = React.useActionState(saveCoursePageAction, idle)
  const coverInput = React.useRef<HTMLInputElement>(null)
  if (shown !== version) {
    setShown(version)
    setValues(start())
    setCoverFile(null)
    setRemoveCover(false)
  }

  const coverPreview = React.useMemo(
    () => (coverFile ? URL.createObjectURL(coverFile) : undefined),
    [coverFile],
  )
  React.useEffect(
    () => () => {
      if (coverPreview) URL.revokeObjectURL(coverPreview)
    },
    [coverPreview],
  )

  const { title, summary, outcomes, prerequisite } = values
  const set = (next: Partial<Values>) => setValues((current) => ({ ...current, ...next }))
  const dirty =
    Boolean(coverFile) ||
    removeCover ||
    JSON.stringify({ ...values, outcomes: outcomes.filter(Boolean) }) !==
      JSON.stringify({ ...initial, outcomes: initial.outcomes })

  const meta = dirty
    ? 'Unsaved changes'
    : course.state === 'draft' || course.hasDraft
      ? `Saved ${formatDateTime(course.updatedAt)}`
      : undefined
  const shownCover = removeCover ? undefined : cover

  return (
    <form
      action={(form) => {
        if (coverFile) form.set('cover', coverFile)
        return action(form)
      }}
      className="flex flex-col gap-6"
    >
      <Input type="hidden" name="course" value={courseSlug} />
      <Input type="hidden" name="removeCover" value={String(removeCover)} />
      <EditorHeader
        title={course.title}
        state={<PublishStateBadge state={course.state} hasDraft={course.hasDraft} />}
        meta={meta}
        tabs={nav}
        previewHref={`/discover/${courseSlug}`}
        actions={
          canEdit && (
            <>
              <Button
                type="submit"
                name="intent"
                value="draft"
                variant={canPublish ? 'outline' : 'default'}
                size="lg"
                disabled={pending || !dirty}
              >
                {pending ? 'Saving…' : 'Save draft'}
              </Button>
              {canPublish && (dirty || course.state === 'draft' || course.hasDraft) && (
                <Button type="submit" name="intent" value="publish" size="lg" disabled={pending}>
                  {course.state === 'draft' ? 'Publish course' : 'Publish changes'}
                </Button>
              )}
            </>
          )
        }
      />
      {notice}
      <ActionMessage state={state} pending={pending} />

      <SplitLayout
        main={
          <fieldset disabled={!canEdit} className="contents">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="course-title">Course title</FieldLabel>
                <Input
                  id="course-title"
                  name="title"
                  required
                  maxLength={120}
                  value={title}
                  onChange={(event) => set({ title: event.target.value })}
                  className="h-10"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="course-summary">Summary</FieldLabel>
                <Textarea
                  id="course-summary"
                  name="summary"
                  maxLength={1000}
                  value={summary}
                  rows={3}
                  onChange={(event) => set({ summary: event.target.value })}
                />
              </Field>
              <FieldSet>
                <FieldLegend variant="label">What learners will do</FieldLegend>
                <ul className="flex flex-col gap-2">
                  {outcomes.map((outcome, index) => (
                    <li key={index} className="flex items-center gap-2">
                      <Input
                        aria-label={`Outcome ${index + 1}`}
                        name="outcome"
                        maxLength={200}
                        value={outcome}
                        onChange={(event) =>
                          set({
                            outcomes: outcomes.map((value, position) =>
                              position === index ? event.target.value : value,
                            ),
                          })
                        }
                        className="h-10"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove outcome ${index + 1}`}
                        disabled={outcomes.length === 1}
                        onClick={() =>
                          set({ outcomes: outcomes.filter((_, position) => position !== index) })
                        }
                      >
                        <XIcon />
                      </Button>
                    </li>
                  ))}
                </ul>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-fit text-muted-foreground"
                  disabled={outcomes.length >= 12}
                  onClick={() => set({ outcomes: [...outcomes, ''] })}
                >
                  <PlusIcon data-icon="inline-start" />
                  Add outcome
                </Button>
              </FieldSet>
              <Field>
                <FieldLabel htmlFor="course-prerequisite">Prerequisite</FieldLabel>
                <Input
                  id="course-prerequisite"
                  name="prerequisite"
                  maxLength={300}
                  value={prerequisite}
                  onChange={(event) => set({ prerequisite: event.target.value })}
                  className="h-10"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="course-cover">Cover photograph</FieldLabel>
                <Input
                  ref={coverInput}
                  id="course-cover"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(event) => {
                    setCoverFile(event.target.files?.[0] ?? null)
                    setRemoveCover(false)
                  }}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => coverInput.current?.click()}
                  >
                    <ImagePlusIcon data-icon="inline-start" />
                    {cover || coverFile ? 'Choose another photograph' : 'Choose a photograph'}
                  </Button>
                  {(coverFile || (cover && !removeCover)) && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        if (coverFile) setCoverFile(null)
                        else setRemoveCover(true)
                        if (coverInput.current) coverInput.current.value = ''
                      }}
                    >
                      {coverFile ? 'Keep the current cover' : 'Remove cover'}
                    </Button>
                  )}
                </div>
                <FieldDescription>
                  {coverFile
                    ? `${coverFile.name} · saved with the page`
                    : 'JPG, PNG or WebP, up to 20 MB. Wide photographs work best.'}
                </FieldDescription>
              </Field>
            </FieldGroup>
          </fieldset>
        }
        aside={
          <section aria-labelledby="preview-title" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="preview-title" className="text-sm font-medium text-muted-foreground">
                Course page preview
              </h2>
              <ToggleGroup
                aria-label="Preview as"
                variant="outline"
                size="sm"
                spacing={0}
                value={[audience]}
                onValueChange={(value: string[]) => value[0] && setAudience(value[0] as Audience)}
              >
                <ToggleGroupItem value="visitor">Visitor</ToggleGroupItem>
                <ToggleGroupItem value="enrolled">Enrolled</ToggleGroupItem>
              </ToggleGroup>
            </div>
            <div aria-live="polite" className="flex flex-col gap-4 rounded-lg border bg-card p-4">
              {coverPreview ? (
                <div className="relative aspect-[21/9] overflow-hidden rounded-lg bg-muted">
                  {/* A local file the person just chose: no optimizer involved. */}
                  <Image
                    src={coverPreview}
                    alt="New cover"
                    fill
                    unoptimized
                    className="object-cover"
                  />
                </div>
              ) : shownCover ? (
                <Photo image={shownCover} ratio="21/9" sizes="(min-width: 1024px) 40vw, 100vw" />
              ) : (
                <PhotoPlaceholder ratio="16/9" label="No cover" />
              )}
              <div className="flex flex-col gap-1">
                <p className="text-2xl font-semibold tracking-tight">
                  {title || 'Untitled course'}
                </p>
                <p className="text-sm text-muted-foreground">With {instructorName}</p>
              </div>
              {summary && <p className="text-sm">{summary}</p>}
              {outcomes.some(Boolean) && (
                <ul className="list-disc pl-5 text-sm text-muted-foreground">
                  {outcomes.filter(Boolean).map((outcome, index) => (
                    <li key={index}>{outcome}</li>
                  ))}
                </ul>
              )}
              {prerequisite && <p className="text-sm text-muted-foreground">{prerequisite}</p>}
              <div className="flex items-center gap-4 border-t pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  tabIndex={-1}
                  aria-disabled
                  className="pointer-events-none"
                >
                  {audience === 'visitor' ? 'Join course' : 'Continue course'}
                </Button>
                <span className="text-sm underline underline-offset-4">View syllabus</span>
              </div>
            </div>
          </section>
        }
      />
    </form>
  )
}
