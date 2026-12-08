import { BookOpenIcon, LayersIcon, UserRoundIcon } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { EnrollButton } from '@/components/learn/action-buttons'
import { instructorOf } from '@/components/learn/course-data'
import { ItemIcon } from '@/components/lms/item-icon'
import { Photo, PhotoPlaceholder } from '@/components/lms/photo'
import { Page, PageTitle, Section } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { plural } from '@/lms/format'
import type { ScreenProps } from '@/lms/page-props'
import { findCourse, learnerItems } from '@/lms/queries'
import type { ItemKind } from '@/lms/types'
import { getViewer, isEnrolled } from '@/lms/viewer'

const kindLabel: Record<ItemKind, string> = {
  lesson: 'Lesson',
  quiz: 'Quiz',
  assignment: 'Assignment',
}

/**
 * 11 · Discover a course: the public course page. The details run down the
 * main column; the cover, the way in and the course's size sit in a side card
 * that stays in view (under the header on narrow screens).
 */
export default async function CourseLandingPage({ params }: ScreenProps<{ course: string }>) {
  const { course: slug } = await params
  const course = await findCourse(slug, { view: 'learning' })
  if (!course) notFound()

  const viewer = await getViewer()
  const enrolled = viewer ? await isEnrolled(viewer, course.slug) : false
  const instructor = await instructorOf(course)
  const visible = learnerItems(course)
  const count = (kind: ItemKind) => visible.filter((item) => item.kind === kind).length

  const wide = cn(buttonVariants({ size: 'lg' }), 'w-full')
  let join: React.ReactNode
  if (enrolled) {
    join = (
      <Link href={`/learning/${course.slug}`} className={wide}>
        Go to course
      </Link>
    )
  } else if (viewer) {
    join = <EnrollButton courseSlug={course.slug} wide />
  } else {
    join = (
      <Link
        href={`/sign-in?returnTo=${encodeURIComponent(`/discover/${course.slug}`)}`}
        className={wide}
      >
        Join course
      </Link>
    )
  }

  const contents = (['lesson', 'quiz', 'assignment'] as const)
    .filter((kind) => count(kind) > 0)
    .map((kind) => plural(count(kind), kindLabel[kind].toLowerCase()))
    .join(', ')
  const facts = [
    { icon: UserRoundIcon, text: `Taught by ${instructor.name}` },
    { icon: LayersIcon, text: plural(course.modules.length, 'module') },
    { icon: BookOpenIcon, text: contents },
  ]

  return (
    <>
      <Topbar crumbs={[{ label: 'Discover', href: '/discover' }, { label: course.title }]} />
      <Page>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-x-12 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <header className="flex flex-col gap-4 lg:col-start-1">
            <PageTitle className="text-4xl">{course.title}</PageTitle>
            {course.summary && (
              <p className="max-w-2xl text-lg text-pretty text-muted-foreground">
                {course.summary}
              </p>
            )}
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
              {facts.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-1.5">
                  <Icon aria-hidden className="size-4" />
                  {text}
                </li>
              ))}
            </ul>
          </header>

          <aside
            aria-label="Join this course"
            className="lg:sticky lg:top-[calc(var(--topbar-height)+2rem)] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start"
          >
            <div className="overflow-hidden rounded-lg border bg-card">
              {course.cover ? (
                <Photo
                  image={course.cover}
                  ratio="3/2"
                  priority
                  sizes="(min-width: 1024px) 22rem, 100vw"
                  className="rounded-none"
                />
              ) : (
                <PhotoPlaceholder label="No cover" className="rounded-none border-0 border-b" />
              )}
              <div className="p-5">{join}</div>
            </div>
          </aside>

          <div className="flex flex-col gap-10 lg:col-start-1">
            {course.outcomes.length > 0 && (
              <Section title="What you’ll learn">
                <ul className="flex list-disc flex-col gap-1.5 pl-5 marker:text-muted-foreground">
                  {course.outcomes.map((outcome) => (
                    <li key={outcome}>{outcome}</li>
                  ))}
                </ul>
              </Section>
            )}

            <Section title="Course outline">
              <div className="flex flex-col gap-6">
                {course.modules.map((module) => {
                  const items = visible.filter((item) => item.moduleNumber === module.number)
                  return (
                    <section
                      key={module.id}
                      aria-labelledby={`module-${module.id}`}
                      className="flex flex-col gap-3"
                    >
                      <h3 id={`module-${module.id}`} className="font-medium">
                        <span className="text-muted-foreground tabular-nums">{module.number}.</span>{' '}
                        {module.title}
                      </h3>
                      {items.length > 0 ? (
                        <ul className="divide-y rounded-lg border">
                          {items.map((item) => (
                            <li key={item.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                              <ItemIcon
                                kind={item.kind}
                                format={item.format}
                                className="size-4 shrink-0 text-muted-foreground"
                              />
                              <span className="flex-1">{item.title}</span>
                              <span className="text-muted-foreground">
                                {item.kind === 'lesson' && item.format === 'video'
                                  ? 'Video'
                                  : item.kind === 'lesson'
                                    ? 'Reading'
                                    : kindLabel[item.kind]}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-muted-foreground">Coming soon</p>
                      )}
                    </section>
                  )
                })}
              </div>
            </Section>

            {course.prerequisite && (
              <Section title="Before you start">
                <p className="text-muted-foreground">{course.prerequisite}</p>
              </Section>
            )}
          </div>
        </div>
      </Page>
    </>
  )
}
