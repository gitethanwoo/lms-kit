import { CheckIcon, LockIcon } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import {
  at,
  itemHref,
  LEARNER_ID,
  momentAfterCompleting,
  nextLearnerItem,
  openLabel,
} from '@/components/learn/course-data'
import { DownloadButton } from '@/components/learn/download-button'
import { FileRow } from '@/components/lms/file-row'
import { Notice } from '@/components/lms/notice'
import { Photo } from '@/components/lms/photo'
import { StateBadge } from '@/components/lms/status-badge'
import { VideoPlayer } from '@/components/lms/video-player'
import { Page, PageActions, PageHeader, Section } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { buttonVariants } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { itemKindLabels, lessonFormatLabels } from '@/lms/format'
import { momentFrom, type ScreenProps } from '@/lms/page-props'
import {
  findCourse,
  findLesson,
  findOutlineItem,
  getFile,
  getProgress,
  learnerItems,
  lockReason,
} from '@/lms/queries'
import type { Course, Lesson } from '@/lms/types'

/** 14 · Resume a lesson, and 32 · Follow an old link to an archived lesson. */
export default async function LessonPage({
  params,
  searchParams,
}: ScreenProps<{ course: string; lesson: string }>) {
  const { course: courseSlug, lesson: lessonSlug } = await params
  const moment = await momentFrom(searchParams, 'watching')
  const course = findCourse(courseSlug, { moment })
  if (!course || course.state !== 'published') notFound()
  const item = findOutlineItem(course, lessonSlug)
  const lesson = findLesson(course.slug, lessonSlug)
  if (!item || item.kind !== 'lesson' || !lesson || item.state === 'draft') notFound()

  const crumbs = [
    { label: 'My learning', href: at('/learning', moment) },
    { label: course.title, href: at(`/learning/${course.slug}`, moment) },
    { label: lesson.title },
  ]

  if (item.state === 'archived') {
    return (
      <>
        <Topbar crumbs={crumbs} />
        <ArchivedLesson course={course} lesson={lesson} moment={moment} />
      </>
    )
  }

  const progress = getProgress(LEARNER_ID, course.slug, { moment })
  const locked = lockReason(course, item, progress)
  const completed = progress.completed.includes(lesson.slug)
  const next = nextLearnerItem(course, lesson.slug)
  // A later lesson that opens only once this one is complete.
  const unlocks = learnerItems(course).find((candidate) => {
    const release = findLesson(course.slug, candidate.slug)?.release
    return (
      candidate.kind === 'lesson' && release?.type === 'after' && release.lessonSlug === lesson.slug
    )
  })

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
                href={at(itemHref(course.slug, prerequisite), moment)}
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
  const texts = blocks.filter((block) => block.type === 'text' && block.text !== lesson.intro)
  const resources = blocks.flatMap((block) =>
    block.type === 'file' ? [getFile(block.fileId)] : [],
  )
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
          <FileRow
            key={file.id}
            name={file.name}
            actions={<DownloadButton fileName={file.name} />}
          />
        ))}
      </div>
    )

  const nextMoment = momentAfterCompleting(lesson.slug, moment)
  const completeHref = next
    ? at(itemHref(course.slug, next), nextMoment)
    : at(`/learning/${course.slug}`, nextMoment)

  return (
    <>
      <Topbar crumbs={crumbs} />
      <Page>
        <PageHeader
          title={lesson.title}
          description={lesson.intro}
          status={
            completed ? (
              <StateBadge tone="done" icon={CheckIcon}>
                Completed
              </StateBadge>
            ) : undefined
          }
        />

        {video?.type === 'video' && (
          <VideoPlayer
            poster={video.poster}
            durationSeconds={video.durationSeconds}
            startAt={startAt}
            title={lesson.title}
          />
        )}

        {texts.length > 0 && (
          <div className="flex max-w-prose flex-col gap-4 text-base leading-relaxed">
            {texts.map((block) => block.type === 'text' && <p key={block.id}>{block.text}</p>)}
          </div>
        )}

        {lesson.transcript ? (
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
                {lesson.transcript.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        ) : (
          <Section title="Resources">{resourceList}</Section>
        )}

        <PageActions
          start={
            unlocks && !completed ? (
              <>
                <LockIcon aria-hidden className="size-4 shrink-0" />
                <span>{unlocks.title} opens when you complete this lesson.</span>
              </>
            ) : (
              next && <span>Next: {next.title}</span>
            )
          }
        >
          {completed ? (
            <Link
              href={
                next
                  ? at(itemHref(course.slug, next), moment)
                  : at(`/learning/${course.slug}`, moment)
              }
              className={buttonVariants({ size: 'lg' })}
            >
              {next ? openLabel(next) : 'Back to course'}
            </Link>
          ) : (
            <Link href={completeHref} className={buttonVariants({ size: 'lg' })}>
              Complete lesson
            </Link>
          )}
        </PageActions>
      </Page>
    </>
  )
}

function ArchivedLesson({
  course,
  lesson,
  moment,
}: {
  course: Course
  lesson: Lesson
  moment: Parameters<typeof at>[1]
}) {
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
              <Link
                href={at(itemHref(course.slug, next), moment)}
                className={buttonVariants({ size: 'lg' })}
              >
                {openLabel(next)}
              </Link>
            </div>
          </article>
        )}

        <Link
          href={at(`/learning/${course.slug}`, moment)}
          className={buttonVariants({ variant: 'link', className: 'w-fit px-0' })}
        >
          View course outline
        </Link>
      </div>
    </Page>
  )
}
