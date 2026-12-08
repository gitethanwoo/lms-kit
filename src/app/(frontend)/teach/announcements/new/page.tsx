import { Page, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { AnnouncementForm } from '@/components/teach/teaching/announcement-form'
import { teachingCourse } from '@/components/teach/teaching/data'
import { formatTime, itemKindLabels } from '@/lms/format'
import { momentFrom, param, type ScreenProps } from '@/lms/page-props'
import { findAssignment, listAnnouncements } from '@/lms/queries'

/** 23 · Announce a change. Opens the latest draft, or a blank one with ?blank=1. */
export default async function NewAnnouncementPage({ searchParams }: ScreenProps) {
  const query = await searchParams
  const moment = await momentFrom(searchParams)
  const course = teachingCourse(moment)
  const drafts = listAnnouncements(course.slug).filter((item) => item.state === 'draft')
  const draft = param(query.blank)
    ? undefined
    : (drafts.find((item) => item.id === param(query.draft)) ?? drafts[drafts.length - 1])
  const assignment = draft?.linkedAssignment ? findAssignment(course.slug, draft.linkedAssignment) : undefined

  return (
    <>
      <Topbar crumbs={[{ label: 'Announcements', href: '/teach/announcements' }, { label: 'New announcement' }]} />
      <Page>
        <PageHeader title="New announcement" description={course.title} />
        <AnnouncementForm
          key={draft?.id ?? 'blank'}
          audiences={[{ value: 'all-enrolled', label: 'All enrolled learners' }]}
          initialSubject={draft?.subject ?? ''}
          initialMessage={draft?.message ?? ''}
          savedLabel={draft ? `Draft saved ${formatTime(draft.at)}` : undefined}
          linked={
            assignment && {
              title: assignment.title,
              detail: `${course.title} · ${itemKindLabels.assignment}`,
              href: `/teach/courses/${course.slug}/assignments/${assignment.slug}`,
            }
          }
          listHref="/teach/announcements"
        />
      </Page>
    </>
  )
}
