import Link from 'next/link'

import { PersonName } from '@/components/lms/person-avatar'
import { Page, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { teachingCourse } from '@/components/teach/teaching/data'
import { PeopleTabs } from '@/components/teach/teaching/people-tabs'
import { TeamAccessForm } from '@/components/teach/teaching/team-access-form'
import { permissionValueLabels, teamRoleLabels } from '@/lms/format'
import { momentFrom, param, type ScreenProps } from '@/lms/page-props'
import { listTeam, permissionLabels, permissionsFor } from '@/lms/queries'
import type { TeamRole } from '@/lms/types'
import { cn } from '@/lib/utils'

const roles: TeamRole[] = ['instructor', 'editor', 'grader']

/** 24 · Team access: who helps teach the course and what each can do. */
export default async function TeamPage({ searchParams }: ScreenProps) {
  const query = await searchParams
  const moment = await momentFrom(searchParams)
  const course = teachingCourse(moment)
  const team = listTeam(course.slug)
  const selected = team.find((member) => member.personId === param(query.member)) ?? team[0]
  const instructors = team.filter((member) => member.role === 'instructor')

  return (
    <>
      <Topbar crumbs={[{ label: 'People', href: '/teach/people' }, { label: 'Teaching team' }]} />
      <Page>
        <PageHeader title="Teaching team" description={course.title}>
          <PeopleTabs active="team" />
        </PageHeader>

        <div className="grid gap-8 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-0">
          <nav aria-label="Team members" className="lg:pr-8">
            <ul className="flex flex-col gap-1">
              {team.map((member) => {
                const active = member.personId === selected?.personId
                return (
                  <li key={member.personId}>
                    <Link
                      href={`/teach/people/team?member=${member.personId}`}
                      aria-current={active ? 'true' : undefined}
                      className={cn(
                        'flex rounded-lg px-3 py-2.5 hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
                        active && 'bg-accent text-accent-foreground hover:bg-accent',
                      )}
                    >
                      <PersonName person={member.person} detail={teamRoleLabels[member.role]} />
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>

          {selected && (
            <section aria-labelledby="member-title" className="flex flex-col gap-6 lg:border-l lg:pl-8">
              <div className="flex flex-col gap-0.5">
                <h2 id="member-title" className="text-xl font-semibold tracking-tight">
                  {selected.person.name}
                </h2>
                <p className="text-sm text-muted-foreground">Course access</p>
              </div>
              <TeamAccessForm
                key={selected.personId}
                memberName={selected.person.name}
                initialRole={selected.role}
                isOwner={selected.personId === course.instructorId}
                roleOptions={roles.map((role) => ({ value: role, label: teamRoleLabels[role] }))}
                permissionLabels={permissionLabels}
                permissionValueLabels={permissionValueLabels}
                permissionsByRole={Object.fromEntries(roles.map((role) => [role, permissionsFor(role)])) as Record<
                  TeamRole,
                  ReturnType<typeof permissionsFor>
                >}
                reviewers={instructors.map((member) => ({ value: member.personId, label: member.person.name }))}
                initialReviewer={instructors[0]?.personId ?? ''}
              />
            </section>
          )}
        </div>
      </Page>
    </>
  )
}
