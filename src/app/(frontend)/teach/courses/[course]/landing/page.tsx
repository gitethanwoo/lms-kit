import { CourseNav } from '@/components/teach/authoring/course-nav'
import { CoursePageEditor } from '@/components/teach/authoring/course-page-editor'
import { courseCrumbs, loadCourse } from '@/components/teach/authoring/load'
import { Page } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import type { ScreenProps } from '@/lms/page-props'
import { getPerson } from '@/lms/queries'

/** 04 · Edit the course page. */
export default async function CourseLandingEditor({ params }: ScreenProps<{ course: string }>) {
  const course = loadCourse((await params).course)

  return (
    <>
      <Topbar crumbs={courseCrumbs(course, { label: 'Course page' })} />
      <Page width="wide">
        <CoursePageEditor
          initial={{
            title: course.title,
            summary: course.summary,
            outcomes: course.outcomes,
            prerequisite: course.prerequisite,
          }}
          instructorName={getPerson(course.instructorId).name}
          cover={course.cover}
          nav={<CourseNav course={course} active="landing" />}
        />
      </Page>
    </>
  )
}
