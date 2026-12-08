import { LinkTabs } from '@/components/lms/link-tabs'
import type { Course } from '@/lms/types'

import { coursePath } from './load'

/** Local navigation for course-wide settings. */
export function CourseNav({
  course,
  active,
}: {
  course: Course
  active: 'outline' | 'landing' | 'access'
}) {
  const base = coursePath(course)
  return (
    <LinkTabs
      label={`${course.title} settings`}
      items={[
        { label: 'Outline', href: `${base}/outline`, active: active === 'outline' },
        { label: 'Course page', href: `${base}/landing`, active: active === 'landing' },
        { label: 'Lesson access', href: `${base}/access`, active: active === 'access' },
      ]}
    />
  )
}
