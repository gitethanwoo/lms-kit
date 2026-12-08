import { BookOpenIcon, LayersIcon, UserRoundIcon } from 'lucide-react'

import { List } from '@/components/lms/list'
import { ItemIcon } from '@/components/lms/item-icon'
import { Section } from '@/components/shell/page'
import { cn } from '@/lib/utils'
import { plural } from '@/lms/format'
import type { ItemKind, LessonFormat } from '@/lms/types'

const kindLabel: Record<ItemKind, string> = {
  lesson: 'Lesson',
  quiz: 'Quiz',
  assignment: 'Assignment',
}

export type LandingModule = {
  id: string
  number: string
  title: string
  items: { id: string; kind: ItemKind; format?: LessonFormat; title: string }[]
}

/**
 * The public course page's layout: details down the main column, and the
 * cover with the way in in a side card that stays in view. The discover page
 * renders it, and so does the course page editor's preview, so the preview is
 * the real page.
 */
export function CourseLanding({
  title,
  summary,
  instructor,
  outcomes,
  prerequisite,
  modules,
  cover,
  join,
  titleAs: Title = 'h1',
}: {
  title: string
  summary?: string
  instructor: string
  outcomes: string[]
  prerequisite?: string
  modules: LandingModule[]
  /** The cover photograph, edge to edge at the top of the side card. */
  cover: React.ReactNode
  /** Join, Go to course, or sign in. */
  join: React.ReactNode
  /** The preview isn't the page's own title, so it doesn't use an h1. */
  titleAs?: 'h1' | 'p'
}) {
  const items = modules.flatMap((module) => module.items)
  const contents = (['lesson', 'quiz', 'assignment'] as const)
    .map((kind) => [kind, items.filter((item) => item.kind === kind).length] as const)
    .filter(([, count]) => count > 0)
    .map(([kind, count]) => plural(count, kindLabel[kind].toLowerCase()))
    .join(', ')
  const facts = [
    { icon: UserRoundIcon, text: `Taught by ${instructor}` },
    { icon: LayersIcon, text: plural(modules.length, 'module') },
    ...(contents ? [{ icon: BookOpenIcon, text: contents }] : []),
  ]

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-x-12 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <header className="flex flex-col gap-4 lg:col-start-1">
        <Title
          className={cn(
            'font-heading text-4xl font-semibold tracking-tight text-balance',
            !title && 'text-muted-foreground',
          )}
        >
          {title || 'Untitled course'}
        </Title>
        {summary && (
          <p className="max-w-2xl text-lg text-pretty text-muted-foreground">{summary}</p>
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
          {cover}
          <div className="p-5">{join}</div>
        </div>
      </aside>

      <div className="flex flex-col gap-10 lg:col-start-1">
        {outcomes.length > 0 && (
          <Section title="What you’ll learn">
            <ul className="flex list-disc flex-col gap-1.5 pl-5 marker:text-muted-foreground">
              {outcomes.map((outcome, index) => (
                <li key={index}>{outcome}</li>
              ))}
            </ul>
          </Section>
        )}

        <Section title="Course outline">
          <div className="flex flex-col gap-6">
            {modules.map((module) => (
              <section key={module.id} className="flex flex-col gap-3">
                <h3 className="font-medium">
                  <span className="text-muted-foreground tabular-nums">{module.number}.</span>{' '}
                  {module.title}
                </h3>
                {module.items.length > 0 ? (
                  <List>
                    {module.items.map((item) => (
                      <li key={item.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                        <ItemIcon
                          kind={item.kind}
                          format={item.format}
                          className="size-4 shrink-0 text-muted-foreground"
                        />
                        <span className="flex-1">{item.title}</span>
                        <span className="text-muted-foreground">
                          {item.kind === 'lesson'
                            ? item.format === 'video'
                              ? 'Video'
                              : 'Reading'
                            : kindLabel[item.kind]}
                        </span>
                      </li>
                    ))}
                  </List>
                ) : (
                  <p className="text-sm text-muted-foreground">Coming soon</p>
                )}
              </section>
            ))}
          </div>
        </Section>

        {prerequisite && (
          <Section title="Before you start">
            <p className="text-muted-foreground">{prerequisite}</p>
          </Section>
        )}
      </div>
    </div>
  )
}
