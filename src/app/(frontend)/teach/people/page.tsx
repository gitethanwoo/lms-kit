import { MailIcon, SearchIcon } from 'lucide-react'

import { PersonName } from '@/components/lms/person-avatar'
import { StateBadge } from '@/components/lms/status-badge'
import { Page, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { CourseSwitcher } from '@/components/teach/teaching/course-switcher'
import {
  courseAssignments,
  learnerActivity,
  teachingWorkspace,
} from '@/components/teach/teaching/data'
import { InviteLearners } from '@/components/teach/teaching/invite-learners'
import { withCourse } from '@/components/teach/teaching/links'
import { NoAccess } from '@/components/teach/teaching/no-access'
import { PeopleTabs } from '@/components/teach/teaching/people-tabs'
import { RosterRowActions } from '@/components/teach/teaching/roster-row-actions'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { param, type ScreenProps } from '@/lms/page-props'
import { listRoster } from '@/lms/queries'
import { Input } from '@/components/ui/input'

/** 19 · Manage the roster. */
export default async function RosterPage({ searchParams }: ScreenProps) {
  const query = await searchParams
  const { courses, course } = await teachingWorkspace(param(query.course), 'instruct')
  if (!course) return <NoAccess crumb="People" need="instruct" />

  const search = param(query.q)?.trim() ?? ''
  const [assignment] = await courseAssignments(course)
  const everyone = await listRoster(course.slug)
  const roster = everyone.filter((row) => {
    if (!search) return true
    const needle = search.toLowerCase()
    return (
      row.person?.name.toLowerCase().includes(needle) || row.email?.toLowerCase().includes(needle)
    )
  })
  const activity = new Map(
    await Promise.all(
      roster.map(
        async (row) =>
          [
            row.id,
            row.status === 'enrolled' && row.learnerId
              ? await learnerActivity(course, row.learnerId)
              : row.learnerId
                ? 'Hasn’t accepted yet'
                : 'No account yet',
          ] as const,
      ),
    ),
  )

  return (
    <>
      <Topbar
        crumbs={[
          { label: 'People', href: withCourse('/teach/people', course.slug) },
          { label: 'Learners' },
        ]}
      />
      <Page>
        <PageHeader
          title="People"
          actions={<InviteLearners courseSlug={course.slug} courseTitle={course.title} />}
        >
          <PeopleTabs active="learners" courseSlug={course.slug} />
          <div className="flex flex-wrap items-center gap-2">
            <form action="/teach/people" role="search" className="w-full max-w-sm">
              <Input type="hidden" name="course" value={course.slug} />
              <InputGroup className="h-9">
                <InputGroupAddon>
                  <SearchIcon />
                </InputGroupAddon>
                <InputGroupInput
                  name="q"
                  defaultValue={search}
                  placeholder="Find a learner"
                  aria-label="Find a learner"
                />
              </InputGroup>
            </form>
            <CourseSwitcher courses={courses} current={course} />
          </div>
        </PageHeader>

        {everyone.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>No learners yet</EmptyTitle>
              <EmptyDescription>Invite learners by email to fill the roster.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : roster.length === 0 ? (
          <p className="text-muted-foreground">No learners match “{search}”.</p>
        ) : (
          <Table className="sm:min-w-xl">
            <TableHeader>
              <TableRow>
                <TableHead>Learner</TableHead>
                <TableHead className="hidden sm:table-cell">Status</TableHead>
                <TableHead className="hidden sm:table-cell">Activity</TableHead>
                <TableHead className="w-12">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {roster.map((row) => {
                const name = row.person?.name ?? row.email ?? 'Invited learner'
                const enrolled = row.status === 'enrolled' && row.learnerId
                return (
                  <TableRow key={row.id}>
                    <TableCell className="max-w-0 py-3 sm:max-w-none">
                      {row.person ? (
                        <PersonName person={row.person} detail={row.email} />
                      ) : (
                        <span className="flex items-center gap-3">
                          <span className="flex size-8 items-center justify-center rounded-full bg-muted">
                            <MailIcon aria-hidden className="size-4 text-muted-foreground" />
                          </span>
                          <span className="truncate font-medium">{name}</span>
                        </span>
                      )}
                      <div className="mt-1.5 ml-11 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm whitespace-normal text-muted-foreground sm:hidden">
                        {row.status === 'enrolled' ? (
                          <StateBadge tone="progress">Enrolled</StateBadge>
                        ) : (
                          <StateBadge>Invite pending</StateBadge>
                        )}
                        {activity.get(row.id)}
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {row.status === 'enrolled' ? (
                        <StateBadge tone="progress">Enrolled</StateBadge>
                      ) : (
                        <StateBadge>Invite pending</StateBadge>
                      )}
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground sm:table-cell">
                      {activity.get(row.id)}
                    </TableCell>
                    <TableCell>
                      <RosterRowActions
                        courseSlug={course.slug}
                        courseTitle={course.title}
                        enrollmentId={row.id}
                        learnerName={name}
                        invited={row.status === 'invited'}
                        recordHref={
                          enrolled && assignment
                            ? withCourse(
                                `/teach/gradebook?learner=${row.learnerId}&item=${assignment.slug}`,
                                course.slug,
                              )
                            : undefined
                        }
                        extensionHref={
                          enrolled && assignment
                            ? withCourse(
                                `/teach/people/${row.learnerId}/extension?assignment=${assignment.slug}`,
                                course.slug,
                              )
                            : undefined
                        }
                      />
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </Page>
    </>
  )
}
