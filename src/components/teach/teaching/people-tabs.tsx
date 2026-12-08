import { LinkTabs } from '@/components/lms/link-tabs'

export function PeopleTabs({ active }: { active: 'learners' | 'team' }) {
  return (
    <LinkTabs
      label="People"
      items={[
        { label: 'Learners', href: '/teach/people', active: active === 'learners' },
        { label: 'Teaching team', href: '/teach/people/team', active: active === 'team' },
      ]}
    />
  )
}
