import { LinkTabs } from '@/components/lms/link-tabs'

import { withCourse } from './links'

export function PeopleTabs({
  active,
  courseSlug,
}: {
  active: 'learners' | 'team'
  courseSlug: string
}) {
  return (
    <LinkTabs
      label="People"
      items={[
        {
          label: 'Learners',
          href: withCourse('/teach/people', courseSlug),
          active: active === 'learners',
        },
        {
          label: 'Teaching team',
          href: withCourse('/teach/people/team', courseSlug),
          active: active === 'team',
        },
      ]}
    />
  )
}
