import { Page } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { AccessNotice } from '@/components/teach/authoring/access-notice'
import { CourseNav } from '@/components/teach/authoring/course-nav'
import { CoursePageEditor } from '@/components/teach/authoring/course-page-editor'
import { courseCrumbs, instructorName, loadCourse } from '@/components/teach/authoring/load'
import type { ScreenProps } from '@/lms/page-props'

/** 04 · Edit the course page. */
export default async function CourseLandingEditor({ params }: ScreenProps<{ course: string }>) {
  const { course, role, canEdit, canPublish } = await loadCourse((await params).course)
  const instructor = await instructorName(course)

  return (
    <>
      <Topbar crumbs={courseCrumbs(course, { label: 'Course page' })} />
      <Page width="wide">
        <CoursePageEditor
          courseSlug={course.slug}
          version={course.updatedAt}
          initial={{
            title: course.title,
            summary: course.summary,
            outcomes: course.outcomes,
            prerequisite: course.prerequisite,
          }}
          course={course}
          instructorName={instructor}
          cover={course.cover}
          canEdit={canEdit}
          canPublish={canPublish}
          nav={<CourseNav course={course} active="landing" />}
          notice={
            <AccessNotice
              role={role}
              canEdit={canEdit}
              canPublish={canPublish}
              instructor={instructor}
            />
          }
        />
      </Page>
    </>
  )
}
