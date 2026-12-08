import { redirect } from 'next/navigation'

import { Page, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { CreateCourseForm } from '@/components/teach/authoring/create-course-form'
import { canCreateCourses } from '@/lms/commands/authoring'
import { requireTeacher, teachingCourses } from '@/lms/viewer'

/** 02 · Create a course. */
export default async function NewCoursePage() {
  const viewer = await requireTeacher()
  if (!canCreateCourses(viewer)) redirect('/teach/courses')
  const courses = await teachingCourses(viewer)

  return (
    <>
      <Topbar
        crumbs={[{ label: 'Courses', href: '/teach/courses' }, { label: 'Create a course' }]}
      />
      <Page width="narrow">
        <PageHeader title="Create a course" />
        <CreateCourseForm courses={courses.map(({ slug, title }) => ({ slug, title }))} />
      </Page>
    </>
  )
}
