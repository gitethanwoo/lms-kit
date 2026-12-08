import { Page, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { AnnouncementForm } from '@/components/teach/teaching/announcement-form'
import { teachingWorkspace } from '@/components/teach/teaching/data'
import { withCourse } from '@/components/teach/teaching/links'
import { NoAccess } from '@/components/teach/teaching/no-access'
import { formatTime, itemKindLabels } from '@/lms/format'
import { param, type ScreenProps } from '@/lms/page-props'
import { findAssignment, listAnnouncements, listRoster } from '@/lms/queries'

/** 23 · Announce a change. Opens the latest draft, or a blank one with ?blank=1. */
export default async function NewAnnouncementPage({ searchParams }: ScreenProps) {
  const query = await searchParams
  const { course } = await teachingWorkspace(param(query.course), 'instruct')
  if (!course) return <NoAccess crumb="Announcements" need="instruct" />

  const drafts = (await listAnnouncements(course.slug)).filter((item) => item.state === 'draft')
  const draft = param(query.blank)
    ? undefined
    : (drafts.find((item) => item.id === param(query.draft)) ?? drafts[0])
  const assignment = draft?.linkedAssignment
    ? await findAssignment(course.slug, draft.linkedAssignment)
    : undefined
  const listHref = withCourse('/teach/announcements', course.slug)
  const enrolled = (await listRoster(course.slug)).filter((row) => row.status === 'enrolled').length

  return (
    <>
      <Topbar
        crumbs={[
          { label: 'Announcements', href: listHref },
          { label: draft ? 'Draft announcement' : 'New announcement' },
        ]}
      />
      <Page>
        <PageHeader title={draft ? 'Draft announcement' : 'New announcement'} />
        <AnnouncementForm
          key={draft ? `${draft.id}-${draft.at}` : 'blank'}
          courseSlug={course.slug}
          announcementId={draft?.id}
          audiences={[{ value: 'all-enrolled', label: `Everyone in ${course.title}` }]}
          reach={`Emails ${enrolled} ${enrolled === 1 ? 'learner' : 'learners'} when posted`}
          initialSubject={draft?.subject ?? ''}
          initialMessage={draft?.message ?? ''}
          savedLabel={draft ? `Draft saved ${formatTime(draft.at)}` : undefined}
          justSaved={Boolean(draft && param(query.saved))}
          linked={
            assignment && {
              title: assignment.title,
              detail: itemKindLabels.assignment,
              href: `/teach/courses/${course.slug}/assignments/${assignment.slug}`,
            }
          }
          listHref={listHref}
        />
      </Page>
    </>
  )
}
