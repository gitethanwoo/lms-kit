import { redirect } from 'next/navigation'

import { loadCourse } from '@/components/teach/authoring/load'
import type { ScreenProps } from '@/lms/page-props'

export default async function CourseHome({ params }: ScreenProps<{ course: string }>) {
  const { course } = await loadCourse((await params).course)
  redirect(`/teach/courses/${course.slug}/outline`)
}
