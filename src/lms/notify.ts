import { appUrl } from '@/lib/app-url'
import { sendEmail, type Email } from '@/lib/email'

import { formatDateTime, formatScore } from './format'
import { findCourse, findRecipient, listEnrolledRecipients, type Recipient } from './queries'
import { timeZone } from './time'

/**
 * Course email. Teaching commands call these after their write has succeeded.
 * Each one starts sending and returns at once: looking up recipients and
 * sending happen in the background, and a failure is logged, never thrown,
 * so email can't slow down or undo a change. How mail is sent (SES, SMTP or
 * the server log) is up to `sendEmail`.
 *
 * Every email has a plain-text body and a simple HTML version of the same
 * words. Links are absolute, from APP_URL.
 */

// Running in the background

const inFlight = new Set<Promise<void>>()

function inBackground(label: string, work: () => Promise<void>) {
  const promise: Promise<void> = work()
    .catch((error: unknown) => console.error(`[notify] ${label} failed`, error))
    .finally(() => inFlight.delete(promise))
  inFlight.add(promise)
}

/** Resolves once every email started so far is sent or has failed. For scripts and tests. */
export async function settleNotifications() {
  while (inFlight.size > 0) await Promise.all(inFlight)
}

/** Sends one email per recipient, a few at a time; failures are logged per address. */
async function sendEach(label: string, emails: Email[]) {
  const queue = [...emails]
  const worker = async () => {
    for (let email = queue.shift(); email; email = queue.shift()) {
      try {
        await sendEmail(email)
      } catch (error) {
        console.error(`[notify] ${label}: couldn’t email ${email.to}`, error)
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(4, queue.length) }, worker))
}

// Templates

type Message = {
  /** Paragraphs, in order. A paragraph keeps its own line breaks. */
  paragraphs: string[]
  /** Quoted text, such as feedback, shown after the paragraphs. */
  quote?: { label: string; text: string }
  action: { label: string; url: string }
  /** A last, smaller line. */
  footnote?: string
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

const htmlText = (value: string) => escapeHtml(value).replaceAll('\n', '<br>')

function render(message: Message): Pick<Email, 'text' | 'html'> {
  const text = [
    ...message.paragraphs,
    ...(message.quote ? [`${message.quote.label}:\n${message.quote.text}`] : []),
    `${message.action.label}:\n${message.action.url}`,
    ...(message.footnote ? [message.footnote] : []),
  ].join('\n\n')

  const p = 'margin:0 0 16px;line-height:1.5'
  const html = [
    '<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;font-size:15px;color:#111;max-width:560px">',
    ...message.paragraphs.map((paragraph) => `<p style="${p}">${htmlText(paragraph)}</p>`),
    ...(message.quote
      ? [
          `<p style="${p};font-weight:600">${escapeHtml(message.quote.label)}</p>`,
          `<blockquote style="margin:0 0 16px;padding:8px 12px;border-left:3px solid #ddd;color:#333;line-height:1.5">${htmlText(message.quote.text)}</blockquote>`,
        ]
      : []),
    `<p style="${p}"><a href="${escapeHtml(message.action.url)}" style="display:inline-block;padding:10px 16px;border-radius:6px;background:#111;color:#fff;text-decoration:none">${escapeHtml(message.action.label)}</a></p>`,
    `<p style="${p};font-size:13px;color:#555">Or open this link: <a href="${escapeHtml(message.action.url)}" style="color:#555">${escapeHtml(message.action.url)}</a></p>`,
    ...(message.footnote
      ? [`<p style="${p};font-size:13px;color:#555">${htmlText(message.footnote)}</p>`]
      : []),
    '</div>',
  ].join('\n')

  return { text, html }
}

const greeting = (recipient?: Pick<Recipient, 'firstName'>) =>
  recipient ? `Hi ${recipient.firstName},` : 'Hi,'

/** "Fri, Dec 18, 5:00 PM EST", in the app's time zone. */
function formatDeadline(iso: string) {
  const zone = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'short' })
    .formatToParts(new Date(iso))
    .find((part) => part.type === 'timeZoneName')?.value
  return zone ? `${formatDateTime(iso)} ${zone}` : formatDateTime(iso)
}

const assignmentUrl = (courseSlug: string, assignmentSlug: string) =>
  appUrl(`/learning/${courseSlug}/assignments/${assignmentSlug}`)

async function courseTitle(courseSlug: string) {
  return (await findCourse(courseSlug))?.title ?? 'your course'
}

// Notifications

/** Invitations: each newly invited address gets a link to the course page, where they enroll. */
export function notifyInvited(input: {
  courseSlug: string
  /** Addresses just invited, and the account each belongs to when there is one. */
  invitees: { email: string; userId?: string }[]
  invitedBy: string
}) {
  if (input.invitees.length === 0) return
  inBackground('invitations', async () => {
    const title = await courseTitle(input.courseSlug)
    const url = appUrl(`/discover/${input.courseSlug}`)
    const emails = await Promise.all(
      input.invitees.map(async ({ email, userId }): Promise<Email> => {
        const recipient = userId ? await findRecipient(userId) : undefined
        return {
          to: email,
          subject: `You’re invited to ${title}`,
          ...render({
            paragraphs: [
              greeting(recipient),
              `${input.invitedBy} invited you to ${title} on Folio.`,
              recipient
                ? 'Open the course and choose Enroll to join.'
                : `Open the course and sign up with this email address (${email}) to join. Once you’ve signed up you’ll come back to the course.`,
            ],
            action: { label: 'Open the course', url },
            footnote: 'If you weren’t expecting this, you can ignore this email.',
          }),
        }
      }),
    )
    await sendEach('invitations', emails)
  })
}

/** A posted announcement: to everyone enrolled in the course, one email each. */
export function notifyAnnouncement(input: {
  courseSlug: string
  subject: string
  message: string
  postedBy: string
}) {
  inBackground('announcement', async () => {
    const [title, recipients] = await Promise.all([
      courseTitle(input.courseSlug),
      listEnrolledRecipients(input.courseSlug),
    ])
    const body = render({
      paragraphs: [input.message, `— ${input.postedBy}, ${title}`],
      action: { label: 'Open the course', url: appUrl(`/learning/${input.courseSlug}`) },
      footnote: `You’re getting this because you’re enrolled in ${title}.`,
    })
    await sendEach(
      'announcement',
      recipients.map((recipient) => ({
        to: recipient.email,
        subject: `${title}: ${input.subject}`,
        ...body,
      })),
    )
  })
}

/** A returned review: a revision request with the feedback, or the grade. */
export function notifyReviewReturned(input: {
  courseSlug: string
  assignment: { slug: string; title: string }
  learnerId: string
  outcome: 'revision-requested' | 'graded'
  score: number
  total: number
  feedback: string
  reviewedBy: string
}) {
  inBackground('review', async () => {
    const [title, learner] = await Promise.all([
      courseTitle(input.courseSlug),
      findRecipient(input.learnerId),
    ])
    if (!learner) return
    const where = `${input.assignment.title} in ${title}`
    const feedback = input.feedback.trim()
    const email: Email =
      input.outcome === 'revision-requested'
        ? {
            to: learner.email,
            subject: `Revision requested: ${input.assignment.title}`,
            ...render({
              paragraphs: [
                greeting(learner),
                `${input.reviewedBy} reviewed your work on ${where} and asked for a revision.`,
              ],
              quote: { label: 'Feedback', text: feedback },
              action: {
                label: 'Send a revision',
                url: assignmentUrl(input.courseSlug, input.assignment.slug),
              },
            }),
          }
        : {
            to: learner.email,
            subject: `Graded: ${input.assignment.title}`,
            ...render({
              paragraphs: [
                greeting(learner),
                `${input.reviewedBy} graded your work on ${where}: ${formatScore(input.score, input.total)}.`,
              ],
              quote: feedback ? { label: 'Feedback', text: feedback } : undefined,
              action: { label: 'See your feedback', url: appUrl('/feedback') },
            }),
          }
    await sendEmail(email)
  })
}

/** An extension: the learner's new deadline, on the app's clock. */
export function notifyExtension(input: {
  courseSlug: string
  assignment: { slug: string; title: string }
  learnerId: string
  until: string
  grantedBy: string
}) {
  inBackground('extension', async () => {
    const [title, learner] = await Promise.all([
      courseTitle(input.courseSlug),
      findRecipient(input.learnerId),
    ])
    if (!learner) return
    await sendEmail({
      to: learner.email,
      subject: `New deadline for ${input.assignment.title}`,
      ...render({
        paragraphs: [
          greeting(learner),
          `${input.grantedBy} gave you more time on ${input.assignment.title} in ${title}.`,
          `Your new deadline is ${formatDeadline(input.until)}.`,
        ],
        action: {
          label: 'Open the assignment',
          url: assignmentUrl(input.courseSlug, input.assignment.slug),
        },
      }),
    })
  })
}
