import Link from 'next/link'
import { notFound } from 'next/navigation'

import { DocumentThumb } from '@/components/lms/document-thumb'
import { StateBadge } from '@/components/lms/status-badge'
import { courseCrumbs, coursePath, loadLesson } from '@/components/teach/authoring/load'
import { Page, PageHeader, Section } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { buttonVariants } from '@/components/ui/button'
import { formatDateTime, plural } from '@/lms/format'
import { param, type ScreenProps } from '@/lms/page-props'
import { getFile, getPerson, lessonHistory } from '@/lms/queries'
import { cn } from '@/lib/utils'

type Params = { course: string; lesson: string }

/** 33 · Lesson history: pick an earlier version and restore it as a draft. */
export default async function LessonHistoryPage({ params, searchParams }: ScreenProps<Params>) {
  const { course: courseSlug, lesson: lessonSlug } = await params
  const { course, lesson } = loadLesson(courseSlug, lessonSlug)
  const revisions = lessonHistory(lesson.slug)
  const lessonHref = `${coursePath(course)}/lessons/${lesson.slug}`
  const historyHref = `${lessonHref}/history`

  const requested = param((await searchParams).revision)
  const selected = requested ? revisions.find((revision) => revision.id === requested) : revisions[0]
  if (requested && !selected) notFound()

  return (
    <>
      <Topbar crumbs={courseCrumbs(course, { label: lesson.title, href: lessonHref }, { label: 'History' })} />
      <Page>
        <PageHeader title="Lesson history" description={lesson.title} />
        {!selected ? (
          <p className="text-muted-foreground">No saved versions yet.</p>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <nav aria-label="Versions">
              <ol className="flex flex-col gap-1">
                {revisions.map((revision) => {
                  const active = revision.id === selected.id
                  return (
                    <li key={revision.id}>
                      <Link
                        href={`${historyHref}?revision=${revision.id}`}
                        aria-current={active ? 'true' : undefined}
                        className={cn(
                          'flex flex-col gap-1 rounded-lg px-4 py-3 transition-colors hover:bg-muted',
                          active && 'bg-muted',
                        )}
                      >
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-medium">{revision.label}</span>
                          {revision.kind === 'draft' && <StateBadge>Current draft</StateBadge>}
                          {revision.kind === 'published' && <StateBadge tone="progress">Learners see this</StateBadge>}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          {getPerson(revision.authorId).name} · {formatDateTime(revision.at)}
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ol>
            </nav>

            <Section title={selected.label} description={formatDateTime(selected.at)} className="lg:border-l lg:pl-8">
              <div className="flex items-start gap-4 rounded-lg border p-4">
                <DocumentThumb file={getFile(selected.fileId)} className="w-32 shrink-0" />
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="font-medium">{getFile(selected.fileId).name}</span>
                  <span className="text-sm text-muted-foreground">
                    {plural(getFile(selected.fileId).pages, 'page')}
                  </span>
                </div>
              </div>
              {selected.kind === 'draft' ? (
                <>
                  <p className="text-sm text-muted-foreground">This is the draft you’re working on.</p>
                  <Link href={lessonHref} className={buttonVariants({ size: 'lg', className: 'w-fit' })}>
                    Continue editing
                  </Link>
                </>
              ) : (
                <>
                  <p className="text-sm text-muted-foreground">
                    Restoring creates a new draft. Learners keep seeing the published lesson.
                  </p>
                  <Link href={lessonHref} className={buttonVariants({ size: 'lg', className: 'w-fit' })}>
                    Restore as draft
                  </Link>
                </>
              )}
            </Section>
          </div>
        )}
      </Page>
    </>
  )
}
