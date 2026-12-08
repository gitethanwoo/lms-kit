import type { Course } from '@/lms/types'

import { UrlSelect } from './url-select'

/** Switch the teaching screens between the courses the viewer teaches. Hidden for one course. */
export function CourseSwitcher({ courses, current }: { courses: Course[]; current: Course }) {
  if (courses.length < 2) return null
  return (
    <UrlSelect
      name="course"
      label="Course"
      value={current.slug}
      options={courses.map((course) => ({ value: course.slug, label: course.title }))}
      resetOthers
    />
  )
}
