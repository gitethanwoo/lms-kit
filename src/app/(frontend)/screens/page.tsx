import { ArrowUpRightIcon } from 'lucide-react'
import Link from 'next/link'

import { StateBadge } from '@/components/lms/status-badge'
import { FolioMark } from '@/components/shell/folio-mark'
import { Page, PageHeader, Section } from '@/components/shell/page'
import { momentLabels } from '@/lms/demo/moments'
import { screens, type Journey } from '@/lms/screens'

export const metadata = { title: 'Screens · Folio' }

const journeys: { journey: Journey; description: string }[] = [
  { journey: 'Build a course', description: 'Nora sets up The Photographic Eye.' },
  { journey: 'Change published work', description: 'Edits to a course people are already taking.' },
  { journey: 'Learn', description: 'Maya joins the course and works through it.' },
  { journey: 'Assignment', description: 'Light study, from brief to grade, across both roles.' },
  { journey: 'Teach', description: 'Running the course day to day.' },
]

/** Every screen from the flow atlas, grouped by journey, linking to the live route. */
export default function ScreensPage() {
  return (
    <>
      <header className="flex h-(--topbar-height) items-center border-b px-4 sm:px-6 lg:px-10">
        <FolioMark />
      </header>
      <main>
        <Page width="narrow">
          <PageHeader
            title="Screens"
            description="Each screen from the flow atlas, running on demo data. Screens that depend on where Maya is in the course link to that moment."
          />
          {journeys.map(({ journey, description }) => (
            <Section key={journey} title={journey} description={description}>
              <ul className="flex flex-col divide-y rounded-lg border">
                {screens
                  .filter((screen) => screen.journey === journey)
                  .map((screen) => (
                    <li key={screen.number}>
                      <Link
                        href={screen.href}
                        className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none"
                      >
                        <span className="w-6 text-sm tabular-nums text-muted-foreground">{screen.number}</span>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="font-medium">{screen.title}</span>
                          {screen.moment && (
                            <span className="truncate text-sm text-muted-foreground">
                              {momentLabels[screen.moment]}
                            </span>
                          )}
                        </span>
                        <StateBadge className="hidden sm:inline-flex">
                          {screen.role === 'instructor' ? 'Instructor' : 'Learner'}
                        </StateBadge>
                        <ArrowUpRightIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                      </Link>
                    </li>
                  ))}
              </ul>
            </Section>
          ))}
        </Page>
      </main>
    </>
  )
}
