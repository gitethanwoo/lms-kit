import { Flash } from '@/components/lms/flash'
import { PersonName } from '@/components/lms/person-avatar'
import { Page, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { AddTeamMember } from '@/components/teach/teaching/add-team-member'
import { CourseSwitcher } from '@/components/teach/teaching/course-switcher'
import { teachingWorkspace } from '@/components/teach/teaching/data'
import { withCourse } from '@/components/teach/teaching/links'
import { NoAccess } from '@/components/teach/teaching/no-access'
import { PeopleTabs } from '@/components/teach/teaching/people-tabs'
import { RemoveFromTeam, TeamRoleSelect } from '@/components/teach/teaching/team-member-controls'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { teamRoleDescriptions, teamRoleLabels } from '@/lms/format'
import { param, type ScreenProps } from '@/lms/page-props'
import { listTeam } from '@/lms/queries'
import type { TeamRole } from '@/lms/types'

const roles: TeamRole[] = ['instructor', 'editor', 'grader']
const roleOptions = roles.map((role) => ({
  value: role,
  label: teamRoleLabels[role],
  description: teamRoleDescriptions[role],
}))

/** 24 · Team access: who helps teach the course, and in what role. */
export default async function TeamPage({ searchParams }: ScreenProps) {
  const query = await searchParams
  const { courses, course } = await teachingWorkspace(param(query.course), 'instruct')
  if (!course) return <NoAccess crumb="People" need="instruct" />

  const team = await listTeam(course.slug)
  const added = team.find((member) => member.personId === param(query.added))
  const instructors = team.filter((member) => member.role === 'instructor')
  /** Why a member's role is fixed, if it is. */
  const fixedRole = (personId: string) => {
    if (personId === course.instructorId) return 'Course owner'
    if (instructors.length === 1 && instructors[0].personId === personId) return 'Only instructor'
    return undefined
  }

  return (
    <>
      <Topbar
        crumbs={[
          { label: 'People', href: withCourse('/teach/people', course.slug) },
          { label: 'Teaching team' },
        ]}
      />
      <Page>
        {added && (
          <Flash
            title={`Added ${added.person.name} as ${teamRoleLabels[added.role].toLowerCase()}`}
            clear={['added']}
          />
        )}
        <PageHeader
          title="People"
          actions={<AddTeamMember courseSlug={course.slug} roleOptions={roleOptions} />}
        >
          <PeopleTabs active="team" courseSlug={course.slug} />
          {courses.length > 1 && (
            <div className="flex flex-wrap gap-2">
              <CourseSwitcher courses={courses} current={course} />
            </div>
          )}
        </PageHeader>

        <Table className="sm:min-w-xl">
          <TableHeader>
            <TableRow>
              <TableHead>Member</TableHead>
              <TableHead className="hidden w-56 sm:table-cell">Role</TableHead>
              <TableHead className="w-20 sm:w-28">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {team.map((member) => {
              const fixed = fixedRole(member.personId)
              const roleCell = fixed ? (
                <span className="flex flex-col">
                  <span>{teamRoleLabels[member.role]}</span>
                  <span className="text-sm text-muted-foreground">{fixed}</span>
                </span>
              ) : (
                <TeamRoleSelect
                  courseSlug={course.slug}
                  memberId={member.personId}
                  memberName={member.person.name}
                  role={member.role}
                  roleOptions={roleOptions}
                />
              )
              return (
                <TableRow key={member.personId}>
                  <TableCell className="max-w-0 py-3 sm:max-w-none">
                    <PersonName person={member.person} detail={member.email} />
                    <div className="mt-2 ml-11 sm:hidden">{roleCell}</div>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">{roleCell}</TableCell>
                  <TableCell className="text-right">
                    {!fixed && (
                      <RemoveFromTeam
                        courseSlug={course.slug}
                        courseTitle={course.title}
                        memberId={member.personId}
                        memberName={member.person.name}
                      />
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </Page>
    </>
  )
}
