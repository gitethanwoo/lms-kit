import { SearchIcon } from 'lucide-react'

import { PersonName } from '@/components/lms/person-avatar'
import { StateBadge } from '@/components/lms/status-badge'
import { Page, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { courseAssignments, learnerActivity, teachingCourse, withMoment } from '@/components/teach/teaching/data'
import { InviteLearners } from '@/components/teach/teaching/invite-learners'
import { PeopleTabs } from '@/components/teach/teaching/people-tabs'
import { RosterRowActions } from '@/components/teach/teaching/roster-row-actions'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { momentFrom, param, type ScreenProps } from '@/lms/page-props'
import { listRoster } from '@/lms/queries'

/** 19 · Manage the roster. */
export default async function RosterPage({ searchParams }: ScreenProps) {
  const query = await searchParams
  const moment = await momentFrom(searchParams)
  const search = param(query.q)?.trim() ?? ''
  const course = teachingCourse(moment)
  const assignment = courseAssignments(course)[0]

  const roster = listRoster(course.slug).filter(
    (row) => !search || row.person.name.toLowerCase().includes(search.toLowerCase()),
  )

  return (
    <>
      <Topbar crumbs={[{ label: 'People', href: '/teach/people' }, { label: 'Course roster' }]} />
      <Page>
        <PageHeader
          title="Course roster"
          description={course.title}
          actions={<InviteLearners courseTitle={course.title} />}
        >
          <PeopleTabs active="learners" />
          <form action="/teach/people" role="search" className="max-w-sm">
            <input type="hidden" name="moment" value={moment} />
            <InputGroup className="h-9">
              <InputGroupAddon>
                <SearchIcon />
              </InputGroupAddon>
              <InputGroupInput name="q" defaultValue={search} placeholder="Find a learner" aria-label="Find a learner" />
            </InputGroup>
          </form>
        </PageHeader>

        {roster.length === 0 ? (
          <p className="text-muted-foreground">No learners match “{search}”.</p>
        ) : (
          <Table className="min-w-xl">
            <TableHeader>
              <TableRow>
                <TableHead>Learner</TableHead>
                <TableHead>Enrollment</TableHead>
                <TableHead>Activity</TableHead>
                <TableHead className="w-12">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {roster.map((row) => (
                <TableRow key={row.learnerId}>
                  <TableCell className="py-3">
                    <PersonName person={row.person} />
                  </TableCell>
                  <TableCell>
                    {row.status === 'enrolled' ? (
                      <StateBadge tone="progress">Enrolled</StateBadge>
                    ) : (
                      <StateBadge>Invite pending</StateBadge>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {row.status === 'enrolled' ? learnerActivity(course, row.learnerId, moment) : 'Resend invitation'}
                  </TableCell>
                  <TableCell>
                    <RosterRowActions
                      learnerName={row.person.name}
                      recordHref={withMoment(
                        `/teach/gradebook?learner=${row.learnerId}&item=${assignment?.slug ?? ''}`,
                        moment,
                      )}
                      extensionHref={`/teach/people/${row.learnerId}/extension?assignment=${assignment?.slug ?? ''}`}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Page>
    </>
  )
}
