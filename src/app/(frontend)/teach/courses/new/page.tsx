import { CreateCourseForm } from '@/components/teach/authoring/create-course-form'
import { Page, PageHeader } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { listCourses } from '@/lms/queries'

/** 02 · Create a course. */
export default function NewCoursePage() {
  const courses = listCourses()
  return (
    <>
      <Topbar crumbs={[{ label: 'Courses', href: '/teach/courses' }, { label: 'Create a course' }]} />
      <Page width="narrow">
        <PageHeader title="Create a course" />
        <CreateCourseForm
          courses={courses.map(({ slug, title }) => ({ slug, title }))}
          defaultTitle="The Photographic Eye"
          next="/teach/courses/photographic-eye/outline"
        />
      </Page>
    </>
  )
}
