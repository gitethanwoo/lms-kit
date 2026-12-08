import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, LockIcon } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { CompleteLessonButton } from '@/components/learn/action-buttons'
import { CourseContents } from '@/components/learn/course-contents'
import { itemHref, nextLearnerItem, openLabel } from '@/components/learn/course-data'
import { DownloadButton } from '@/components/learn/download-button'
import { LessonVideo } from '@/components/learn/lesson-video'
import { FileRow } from '@/components/lms/file-row'
import { Notice } from '@/components/lms/notice'
import { Photo } from '@/components/lms/photo'
import { StateBadge } from '@/components/lms/status-badge'
import { Page, PageHeader, PageTitle, Section } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { buttonVariants } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { itemKindLabels, lessonFormatLabels } from '@/lms/format'
import type { ScreenProps } from '@/lms/page-props'
import {
  findFile,
  findLesson,
  findOutlineItem,
  getProgress,
  learnerItems,
  lockReason,
} from '@/lms/queries'
import type { Course, FileAsset, Lesson } from '@/lms/types'
import { requireEnrollment } from '@/lms/viewer'

/**
 * 14 · Resume a lesson: the video, Complete beside the title, previous and
 * next links, and the course's contents in a panel on the right. Also
 * 32 · Follow an old link to an archived lesson.
 */
export default async function LessonPage({
  params,
}: ScreenProps<{ course: string; lesson: string }>) {
  const { course: courseSlug, lesson: lessonSlug } = await params
  const { viewer, course } = await requireEnrollment(courseSlug)
  if (!course) notFound()
  const item = findOutlineItem(course, lessonSlug)
  if (!item || item.kind !== 'lesson' || item.state === 'draft') notFound()
  // The published lesson only: nothing from an unpublished draft reaches learners.
  const lesson = await findLesson(course.slug, item.slug, { view: 'learning' })
  if (!lesson) notFound()

  const crumbs = [
    { label: 'My learning', href: '/learning' },
    { label: course.title, href: `/learning/${course.slug}` },
    { label: lesson.title },
  ]

  if (item.state === 'archived' || lesson.archived) {
    return (
      <>
        <Topbar crumbs={crumbs} />
        <ArchivedLesson course={course} lesson={lesson} />
      </>
    )
  }

  const progress = await getProgress(viewer.person.id, course.slug)
  const locked = lockReason(course, item, progress)
  const completed = progress.completed.includes(lesson.slug)
  const next = nextLearnerItem(course, lesson.slug)
  // A later lesson that opens only once this one is complete.
  const unlocks = learnerItems(course).find(
    (candidate) => candidate.kind === 'lesson' && candidate.releaseAfter === lesson.slug,
  )

  if (locked) {
    const prerequisite =
      lesson.release.type === 'after'
        ? findOutlineItem(course, lesson.release.lessonSlug)
        : undefined
    return (
      <>
        <Topbar crumbs={crumbs} />
        <Page>
          <PageHeader title={lesson.title} description={lesson.intro} />
          <Notice tone="info" title={`${lesson.title} is locked`}>
            {locked}
          </Notice>
          {prerequisite && (
            <div>
              <Link
                href={itemHref(course.slug, prerequisite)}
                className={buttonVariants({ size: 'lg' })}
              >
                Open {prerequisite.title}
              </Link>
            </div>
          )}
        </Page>
      </>
    )
  }

  const blocks = lesson.published?.blocks ?? []
  const video = blocks.find((block) => block.type === 'video')
  // The lesson's own transcript, or the one made from the video's captions.
  const transcript =
    lesson.transcript ?? (video?.type === 'video' ? video.video.transcript : undefined)
  const texts = blocks.filter((block) => block.type === 'text' && block.text !== lesson.intro)
  const resources = (
    await Promise.all(
      blocks.flatMap((block) => (block.type === 'file' ? [findFile(block.fileId)] : [])),
    )
  ).filter((file): file is FileAsset => Boolean(file))
  const startAt =
    !completed && progress.current?.slug === lesson.slug
      ? (progress.current.positionSeconds ?? 0)
      : 0

  const resourceList =
    resources.length === 0 ? (
      <p className="text-sm text-muted-foreground">This lesson has no files.</p>
    ) : (
      <div className="flex flex-col gap-2">
        {resources.map((file) => (
          <FileRow key={file.id} name={file.name} actions={<DownloadButton file={file} />} />
        ))}
      </div>
    )

  const items = learnerItems(course)
  const index = items.findIndex((candidate) => candidate.slug === lesson.slug)
  const previous = index > 0 ? items[index - 1] : undefined
  const placed = items[index]

  return (
    <>
      <Topbar crumbs={crumbs} />
      <Page>
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="flex min-w-0 flex-col gap-6">
            {video?.type === 'video' && (
              <LessonVideo
                courseSlug={course.slug}
                lessonSlug={lesson.slug}
                trackPosition={!completed}
                completeOnEnd={lesson.completion === 'after-video'}
                videoId={video.video.id}
                src={video.video.src}
                captionsSrc={video.video.captions}
                transcript={transcript}
                poster={video.poster}
                durationSeconds={video.durationSeconds}
                startAt={startAt}
                title={lesson.title}
              />
            )}

            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
              <div className="flex min-w-0 flex-col gap-1.5">
                {placed && (
                  <p className="text-sm text-muted-foreground">
                    Module {placed.moduleNumber} · {placed.moduleTitle}
                  </p>
                )}
                <PageTitle>{lesson.title}</PageTitle>
                {lesson.intro && <p className="text-muted-foreground">{lesson.intro}</p>}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                {completed ? (
                  <div className="flex items-center gap-3">
                    <StateBadge tone="done" icon={CheckIcon}>
                      Completed
                    </StateBadge>
                    {next && (
                      <Link
                        href={itemHref(course.slug, next)}
                        className={buttonVariants({ size: 'lg' })}
                      >
                        Next
                        <ArrowRightIcon data-icon="inline-end" />
                      </Link>
                    )}
                  </div>
                ) : (
                  <CompleteLessonButton courseSlug={course.slug} lessonSlug={lesson.slug} />
                )}
                {unlocks && !completed && (
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <LockIcon aria-hidden className="size-3" />
                    Completing this opens {unlocks.title}
                  </p>
                )}
              </div>
            </div>

            {texts.length > 0 && (
              <div className="flex max-w-prose flex-col gap-4 text-base leading-relaxed">
                {texts.map((block) => block.type === 'text' && <p key={block.id}>{block.text}</p>)}
              </div>
            )}

            {transcript ? (
              <Tabs defaultValue="resources">
                <TabsList variant="line">
                  <TabsTrigger value="resources">Resources</TabsTrigger>
                  <TabsTrigger value="transcript">Transcript</TabsTrigger>
                </TabsList>
                <TabsContent value="resources" className="pt-3">
                  {resourceList}
                </TabsContent>
                <TabsContent value="transcript" className="pt-3">
                  <div className="flex max-w-prose flex-col gap-3 text-base leading-relaxed">
                    {transcript.map((line) => (
                      <p key={line}>{line}</p>
                    ))}
                  </div>
                </TabsContent>
              </Tabs>
            ) : (
              <Section title="Resources">{resourceList}</Section>
            )}

            <nav
              aria-label="Lessons"
              className="flex flex-wrap items-center justify-between gap-4 border-t pt-5 text-sm"
            >
              {previous ? (
                <Link
                  href={itemHref(course.slug, previous)}
                  className="flex items-center gap-2 text-muted-foreground hover:text-foreground"
                >
                  <ArrowLeftIcon aria-hidden className="size-4" />
                  <span>
                    Previous: <span className="font-medium text-foreground">{previous.title}</span>
                  </span>
                </Link>
              ) : (
                <span />
              )}
              {next && (
                <Link
                  href={itemHref(course.slug, next)}
                  className="flex items-center gap-2 text-muted-foreground hover:text-foreground"
                >
                  <span>
                    Next: <span className="font-medium text-foreground">{next.title}</span>
                  </span>
                  <ArrowRightIcon aria-hidden className="size-4" />
                </Link>
              )}
            </nav>
          </div>

          <aside className="lg:sticky lg:top-[calc(var(--topbar-height)+2rem)] lg:max-h-[calc(100vh-var(--topbar-height)-4rem)] lg:overflow-y-auto">
            <CourseContents course={course} progress={progress} activeSlug={lesson.slug} />
          </aside>
        </div>
      </Page>
    </>
  )
}

function ArchivedLesson({ course, lesson }: { course: Course; lesson: Lesson }) {
  const next = nextLearnerItem(course, lesson.slug)

  return (
    <Page>
      <div className="flex max-w-2xl flex-col gap-6">
        <PageHeader
          title="This lesson was archived"
          description={`${lesson.title} is no longer part of ${course.title}.${next ? ' Pick up with the next item in the course.' : ''}`}
        />

        {next && (
          <article className="grid gap-4 rounded-lg border p-4 sm:grid-cols-[minmax(0,10rem)_1fr] sm:items-center sm:gap-6">
            {course.cover && <Photo image={course.cover} sizes="10rem" />}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-col gap-1">
                <h2 className="text-lg font-semibold tracking-tight">{next.title}</h2>
                <p className="text-sm text-muted-foreground">
                  {next.moduleTitle} ·{' '}
                  {next.kind === 'lesson' && next.format
                    ? lessonFormatLabels[next.format]
                    : itemKindLabels[next.kind]}
                </p>
              </div>
              <Link href={itemHref(course.slug, next)} className={buttonVariants({ size: 'lg' })}>
                {openLabel(next)}
              </Link>
            </div>
          </article>
        )}

        <Link
          href={`/learning/${course.slug}`}
          className={buttonVariants({ variant: 'link', className: 'w-fit px-0' })}
        >
          View course outline
        </Link>
      </div>
    </Page>
  )
}
