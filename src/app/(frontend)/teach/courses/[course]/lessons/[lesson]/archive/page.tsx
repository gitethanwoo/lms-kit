import { ArchiveIcon, ClipboardCheckIcon, ListXIcon, type LucideIcon } from 'lucide-react'
import Link from 'next/link'

import { PublishStateBadge } from '@/components/lms/status-badge'
import { Page, PageActions, PageHeader, Section } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { ArchiveButton } from '@/components/teach/authoring/archive-button'
import {
  courseCrumbs,
  coursePath,
  instructorName,
  loadLesson,
} from '@/components/teach/authoring/load'
import { buttonVariants } from '@/components/ui/button'
import { formatDateTime } from '@/lms/format'
import type { ScreenProps } from '@/lms/page-props'

type Params = { course: string; lesson: string }

const impact: { icon: LucideIcon; text: string }[] = [
  { icon: ListXIcon, text: 'Removed from the active outline' },
  { icon: ClipboardCheckIcon, text: 'Completed work stays on learner records' },
  { icon: ArchiveIcon, text: 'Past submissions remain available to graders' },
]

/** 10 · Archive a lesson, with its effect on learners spelled out first. */
export default async function ArchiveLessonPage({ params }: ScreenProps<Params>) {
  const { course: courseSlug, lesson: lessonSlug } = await params
  const { course, lesson, item, canPublish } = await loadLesson(courseSlug, lessonSlug)
  const lessonHref = `${coursePath(course)}/lessons/${lesson.slug}`
  const archived = item.state === 'archived' || Boolean(lesson.archived)

  return (
    <>
      <Topbar
        crumbs={courseCrumbs(
          course,
          { label: lesson.title, href: lessonHref },
          { label: 'Archive' },
        )}
      />
      <Page width="narrow">
        <PageHeader
          title={archived ? 'Archived lesson' : 'Archive lesson'}
          description={
            <span className="flex flex-wrap items-center gap-2">
              {lesson.title}
              <PublishStateBadge state={item.state} hasDraft={item.hasDraft} />
            </span>
          }
        />

        <Section
          title={archived ? 'What learners see now' : 'Impact on learners'}
          className="rounded-lg bg-muted p-5"
        >
          <ul className="flex flex-col gap-3">
            {impact.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3">
                <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                {text}
              </li>
            ))}
          </ul>
        </Section>

        {lesson.published && (
          <Section title="Version history">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3">
              <span className="flex flex-col">
                <span className="font-medium">Published version</span>
                <span className="text-sm text-muted-foreground">
                  {formatDateTime(lesson.published.publishedAt)} · kept with the archived lesson
                </span>
              </span>
              <Link
                href={`${lessonHref}/history`}
                className={buttonVariants({ variant: 'outline' })}
              >
                View history
              </Link>
            </div>
            {lesson.draft && lesson.published && (
              <p className="text-sm text-muted-foreground">
                The unpublished draft saved {formatDateTime(lesson.draft.savedAt)} stays a draft.{' '}
                {archived ? 'Restoring' : 'Archiving'} doesn’t publish it.
              </p>
            )}
          </Section>
        )}

        <PageActions>
          <Link href={lessonHref} className={buttonVariants({ variant: 'ghost', size: 'lg' })}>
            {archived ? 'Back to the lesson' : 'Cancel'}
          </Link>
          {!canPublish ? (
            <span className="text-sm text-muted-foreground">
              Only {await instructorName(course)} can {archived ? 'restore' : 'archive'} lessons.
            </span>
          ) : archived ? (
            <ArchiveButton courseSlug={course.slug} lessonSlug={lesson.slug} archive={false}>
              Restore lesson
            </ArchiveButton>
          ) : (
            <ArchiveButton courseSlug={course.slug} lessonSlug={lesson.slug} archive>
              Archive lesson
            </ArchiveButton>
          )}
        </PageActions>
      </Page>
    </>
  )
}
