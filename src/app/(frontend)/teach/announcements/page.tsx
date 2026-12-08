import { CheckCircle2Icon, PencilLineIcon } from 'lucide-react'
import Link from 'next/link'

import { StateBadge } from '@/components/lms/status-badge'
import { Page, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { teachingCourse } from '@/components/teach/teaching/data'
import { buttonVariants } from '@/components/ui/button'
import { formatDateTime } from '@/lms/format'
import { momentFrom, type ScreenProps } from '@/lms/page-props'
import { listAnnouncements } from '@/lms/queries'

/** Announcements for the course: drafts first, then what was posted. */
export default async function AnnouncementsPage({ searchParams }: ScreenProps) {
  const moment = await momentFrom(searchParams)
  const course = teachingCourse(moment)
  const announcements = [...listAnnouncements(course.slug)].sort((a, b) =>
    a.state === b.state ? b.at.localeCompare(a.at) : a.state === 'draft' ? -1 : 1,
  )

  return (
    <>
      <Topbar crumbs={[{ label: 'Announcements' }]} />
      <Page>
        <PageHeader
          title="Announcements"
          description={course.title}
          actions={
            <Link href="/teach/announcements/new?blank=1" className={buttonVariants({ size: 'lg' })}>
              New announcement
            </Link>
          }
        />
        <ul className="flex flex-col divide-y border-y">
          {announcements.map((announcement) => {
            const href =
              announcement.state === 'draft' ? `/teach/announcements/new?draft=${announcement.id}` : undefined
            return (
              <li key={announcement.id} className="flex flex-col gap-1.5 py-5 sm:flex-row sm:items-start sm:gap-6">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <h2 className="font-semibold">
                    {href ? (
                      <Link href={href} className="hover:underline">
                        {announcement.subject}
                      </Link>
                    ) : (
                      announcement.subject
                    )}
                  </h2>
                  <p className="line-clamp-2 text-sm text-muted-foreground">{announcement.message}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3 text-sm text-muted-foreground">
                  {announcement.state === 'draft' ? (
                    <StateBadge icon={PencilLineIcon}>Draft</StateBadge>
                  ) : (
                    <StateBadge tone="progress" icon={CheckCircle2Icon}>
                      Posted
                    </StateBadge>
                  )}
                  <span>{formatDateTime(announcement.at)}</span>
                </div>
              </li>
            )
          })}
        </ul>
      </Page>
    </>
  )
}
