import { Notice } from '@/components/lms/notice'
import { Page } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { AccessNotice } from '@/components/teach/authoring/access-notice'
import { courseCrumbs, instructorName, loadQuiz } from '@/components/teach/authoring/load'
import { QuizEditor } from '@/components/teach/authoring/quiz-editor'
import { param, type ScreenProps } from '@/lms/page-props'
import { findOutlineItem, listQuizAttempts, listRoster } from '@/lms/queries'

type Params = { course: string; quiz: string }

/** 34 · Build a quiz. `?question=` selects a question (1-based); defaults to the second. */
export default async function QuizEditorPage({ params, searchParams }: ScreenProps<Params>) {
  const { course: courseSlug, quiz: quizSlug } = await params
  const { course, quiz, role, canEdit, canPublish } = await loadQuiz(courseSlug, quizSlug)
  const item = findOutlineItem(course, quiz.slug)

  const query = await searchParams
  const requested = Number(param(query.question))
  const fallback = Math.min(2, quiz.questions.length)
  const number =
    requested >= 1 && requested <= quiz.questions.length ? requested : Math.max(1, fallback)

  // Attempts store answers by position, so changing a taken quiz deserves a warning.
  const roster = await listRoster(course.slug)
  const attempts = (
    await Promise.all(
      roster.flatMap((entry) => (entry.learnerId ? [listQuizAttempts(quiz, entry.learnerId)] : [])),
    )
  ).flat()

  return (
    <>
      <Topbar crumbs={courseCrumbs(course, { label: quiz.title })} />
      <Page>
        <QuizEditor
          courseSlug={course.slug}
          quiz={quiz}
          version={JSON.stringify(quiz)}
          initialQuestion={number - 1}
          status={{ state: item?.state ?? 'draft', hasDraft: Boolean(item?.hasDraft) }}
          canEdit={canEdit}
          canPublish={canPublish}
          previewHref={`/learning/${course.slug}/quizzes/${quiz.slug}`}
          tab={param(query.tab) === 'settings' ? 'settings' : 'questions'}
          baseHref={`/teach/courses/${course.slug}/quizzes/${quiz.slug}`}
          notice={
            <>
              {attempts.length > 0 && canEdit && (
                <Notice title="Learners have already taken this quiz.">
                  Their answers are kept by position. Reordering or removing choices changes how
                  past attempts score once you publish.
                </Notice>
              )}
              <AccessNotice
                role={role}
                canEdit={canEdit}
                canPublish={canPublish}
                instructor={await instructorName(course)}
              />
            </>
          }
        />
      </Page>
    </>
  )
}
