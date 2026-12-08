import { CheckIcon, LockIcon } from 'lucide-react'
import Link from 'next/link'

import { ItemIcon } from '@/components/lms/item-icon'
import { Progress } from '@/components/ui/progress'
import { itemKindLabels, lessonFormatLabels } from '@/lms/format'
import { learnerItems } from '@/lms/queries'
import type { Course, LearnerProgress } from '@/lms/types'
import { cn } from '@/lib/utils'

import { itemHref, itemProgress } from './course-data'

/**
 * The course's items beside a lesson, quiz or assignment: where the learner is,
 * what's done and what's locked, with every open item a link.
 */
export function CourseContents({
  course,
  progress,
  activeSlug,
  className,
}: {
  course: Course
  progress: LearnerProgress
  activeSlug: string
  className?: string
}) {
  const items = learnerItems(course)
  const done = items.filter((item) => progress.completed.includes(item.slug)).length

  return (
    <nav aria-label="Course content" className={cn('flex flex-col gap-4', className)}>
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-sm font-semibold">Course content</h2>
          <span className="text-xs text-muted-foreground tabular-nums">
            {done} of {items.length} done
          </span>
        </div>
        <Progress
          aria-label={`${course.title} progress`}
          value={items.length ? Math.round((done / items.length) * 100) : 0}
        />
      </div>
      {course.modules.map((module) => {
        const moduleItems = items.filter((item) => item.moduleNumber === module.number)
        if (moduleItems.length === 0) return null
        return (
          <section key={module.id} className="flex flex-col gap-1">
            <h3 className="px-2 text-xs font-medium text-muted-foreground">
              {module.number}. {module.title}
            </h3>
            <ol className="flex flex-col">
              {moduleItems.map((item) => {
                const state = itemProgress(course, item, progress)
                const active = item.slug === activeSlug
                const kind =
                  item.kind === 'lesson' && item.format
                    ? lessonFormatLabels[item.format]
                    : itemKindLabels[item.kind]
                const body = (
                  <>
                    <span
                      className={cn(
                        'flex size-5 shrink-0 items-center justify-center rounded-full',
                        state === 'completed' && 'bg-primary text-primary-foreground',
                      )}
                    >
                      {state === 'completed' ? (
                        <CheckIcon aria-hidden className="size-3" />
                      ) : state === 'locked' ? (
                        <LockIcon aria-hidden className="size-3.5 text-muted-foreground" />
                      ) : (
                        <ItemIcon
                          kind={item.kind}
                          format={item.format}
                          className="size-4 text-muted-foreground"
                        />
                      )}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm">{item.title}</span>
                      <span className="text-xs text-muted-foreground">
                        {kind}
                        {state === 'completed' && ' · Done'}
                        {state === 'locked' && ' · Locked'}
                      </span>
                    </span>
                  </>
                )
                return (
                  <li key={item.slug}>
                    {state === 'locked' ? (
                      <div className="flex items-center gap-3 rounded-md px-2 py-2 text-muted-foreground">
                        {body}
                      </div>
                    ) : (
                      <Link
                        href={itemHref(course.slug, item)}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'flex items-center gap-3 rounded-md px-2 py-2 transition-colors hover:bg-muted',
                          active && 'bg-muted font-medium',
                        )}
                      >
                        {body}
                      </Link>
                    )}
                  </li>
                )
              })}
            </ol>
          </section>
        )
      })}
    </nav>
  )
}
