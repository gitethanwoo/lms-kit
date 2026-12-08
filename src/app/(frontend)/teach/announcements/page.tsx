import { CheckCircle2Icon, PencilLineIcon } from 'lucide-react'
import Link from 'next/link'

import { List } from '@/components/lms/list'
import { Flash } from '@/components/lms/flash'
import { StateBadge } from '@/components/lms/status-badge'
import { Page, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { CourseSwitcher } from '@/components/teach/teaching/course-switcher'
import { teachingWorkspace } from '@/components/teach/teaching/data'
import { withCourse } from '@/components/teach/teaching/links'
import { NoAccess } from '@/components/teach/teaching/no-access'
import { buttonVariants } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { formatDateTime } from '@/lms/format'
import { param, type ScreenProps } from '@/lms/page-props'
import { listAnnouncements } from '@/lms/queries'

/** Announcements for the course: drafts first, then what was posted. */
export default async function AnnouncementsPage({ searchParams }: ScreenProps) {
  const query = await searchParams
  const { courses, course } = await teachingWorkspace(param(query.course), 'instruct')
  if (!course) return <NoAccess crumb="Announcements" need="instruct" />

  const announcements = [...(await listAnnouncements(course.slug))].sort((a, b) =>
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
            <>
              <CourseSwitcher courses={courses} current={course} />
              <Link
                href={withCourse('/teach/announcements/new?blank=1', course.slug)}
                className={buttonVariants({ size: 'lg' })}
              >
                New announcement
              </Link>
            </>
          }
        />
        {param(query.posted) && (
          <Flash
            title="Announcement posted"
            description={`It’s being emailed to everyone enrolled in ${course.title}.`}
            clear={['posted']}
          />
        )}
        {announcements.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>No announcements yet</EmptyTitle>
              <EmptyDescription>
                Post an announcement to tell everyone enrolled about a change.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <List>
            {announcements.map((announcement) => {
              const href =
                announcement.state === 'draft'
                  ? withCourse(`/teach/announcements/new?draft=${announcement.id}`, course.slug)
                  : undefined
              return (
                <li
                  key={announcement.id}
                  className="flex flex-col gap-1.5 px-4 py-4 sm:flex-row sm:items-start sm:gap-6"
                >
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
                    <p className="line-clamp-2 text-sm text-muted-foreground">
                      {announcement.message}
                    </p>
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
          </List>
        )}
      </Page>
    </>
  )
}
