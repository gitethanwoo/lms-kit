import { CourseNav } from '@/components/teach/authoring/course-nav'
import { courseCrumbs, itemPath, loadCourse } from '@/components/teach/authoring/load'
import { OutlineEditor } from '@/components/teach/authoring/outline-editor'
import { Page } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import type { ScreenProps } from '@/lms/page-props'

/** 03 · Plan the outline. */
export default async function OutlinePage({ params }: ScreenProps<{ course: string }>) {
  const course = loadCourse((await params).course)
  const modules = course.modules.map((module) => ({
    ...module,
    items: module.items
      .filter((item) => item.state !== 'archived')
      .map((item) => ({ ...item, href: itemPath(course, item) })),
  }))

  return (
    <>
      <Topbar crumbs={courseCrumbs(course, { label: 'Outline' })} />
      <Page>
        <OutlineEditor
          title="Course outline"
          modules={modules}
          nav={<CourseNav course={course} active="outline" />}
        />
      </Page>
    </>
  )
}
