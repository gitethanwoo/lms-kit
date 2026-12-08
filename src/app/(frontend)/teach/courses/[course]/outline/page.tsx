import { Flash } from '@/components/lms/flash'
import { Notice } from '@/components/lms/notice'
import { Page } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { AccessNotice } from '@/components/teach/authoring/access-notice'
import { ArchiveButton } from '@/components/teach/authoring/archive-button'
import { CourseNav } from '@/components/teach/authoring/course-nav'
import {
  courseCrumbs,
  instructorName,
  itemPath,
  loadCourse,
} from '@/components/teach/authoring/load'
import { OutlineEditor } from '@/components/teach/authoring/outline-editor'
import { param, type ScreenProps } from '@/lms/page-props'
import { outlineItems } from '@/lms/queries'

/** 03 · Plan the outline. `?archived=` / `?unarchived=` confirm an archive or its undo. */
export default async function OutlinePage({
  params,
  searchParams,
}: ScreenProps<{ course: string }>) {
  const { course, role, canEdit, canPublish } = await loadCourse((await params).course)
  const query = await searchParams
  const instructor = await instructorName(course)
  const modules = course.modules.map((module) => ({
    ...module,
    // Archived lessons stay in the saved outline but leave the editor.
    items: module.items
      .filter((item) => item.state !== 'archived')
      .map((item) => ({ ...item, href: itemPath(course, item) })),
  }))

  const items = outlineItems(course)
  const archived = items.find((item) => item.slug === param(query.archived))
  const unarchived = items.find((item) => item.slug === param(query.unarchived))

  return (
    <>
      <Topbar crumbs={courseCrumbs(course, { label: 'Outline' })} />
      <Page>
        <OutlineEditor
          courseSlug={course.slug}
          title={course.title}
          previewHref={`/discover/${course.slug}`}
          modules={modules}
          // Archiving changes the items without saving the course, so both count.
          version={JSON.stringify([course.updatedAt, modules])}
          course={course}
          canEdit={canEdit}
          canPublish={canPublish}
          instructor={instructor}
          nav={<CourseNav course={course} active="outline" />}
          notice={
            <>
              <AccessNotice role={role} canEdit={canEdit} canPublish instructor={instructor} />
              {archived?.state === 'archived' && (
                <Notice
                  tone="success"
                  live
                  title={`${archived.title} is archived.`}
                  action={
                    canPublish && (
                      <ArchiveButton
                        courseSlug={course.slug}
                        lessonSlug={archived.slug}
                        archive={false}
                        variant="outline"
                        size="sm"
                      >
                        Undo
                      </ArchiveButton>
                    )
                  }
                >
                  Learners who follow an old link are told it was archived. Its history is kept.
                </Notice>
              )}
              {unarchived && unarchived.state !== 'archived' && (
                <Flash
                  title={`${unarchived.title} is back in the outline.`}
                  clear={['unarchived']}
                />
              )}
            </>
          }
        />
      </Page>
    </>
  )
}
