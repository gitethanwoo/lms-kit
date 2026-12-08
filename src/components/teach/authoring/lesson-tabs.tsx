import { LinkTabs } from '@/components/lms/link-tabs'

/** Tabs under a lesson's editor header: its content, and its saved versions. */
export function LessonTabs({ base, active }: { base: string; active: 'content' | 'history' }) {
  return (
    <LinkTabs
      label="Lesson"
      items={[
        { label: 'Content', href: base, active: active === 'content' },
        { label: 'History', href: `${base}/history`, active: active === 'history' },
      ]}
    />
  )
}
