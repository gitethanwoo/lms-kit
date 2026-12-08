import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2'
import nodemailer, { type Transporter } from 'nodemailer'

export type Email = {
  subject: string
  text: string
  /** Optional HTML version of `text`. Mail clients show it when they can. */
  html?: string
  to: string
}

const defaultFrom = 'Folio <no-reply@folio.localhost>'

let ses: SESv2Client | undefined
let smtp: Transporter | undefined

/**
 * Sends an email through the first transport that is configured:
 *
 * 1. SES when SES_FROM_ADDRESS is set (on AWS once a domain is configured);
 * 2. SMTP when SMTP_URL is set, from EMAIL_FROM. The sandbox points this at
 *    Mailpit (`smtp://localhost:1025`), which catches everything;
 * 3. otherwise the email is printed to the server log, which is how
 *    verification and reset links reach you in plain local development.
 */
export async function sendEmail({ subject, text, html, to }: Email): Promise<void> {
  const sesFrom = process.env.SES_FROM_ADDRESS
  if (sesFrom) {
    ses ??= new SESv2Client({ region: process.env.AWS_REGION })
    await ses.send(
      new SendEmailCommand({
        Content: {
          Simple: {
            Body: { Text: { Data: text }, ...(html ? { Html: { Data: html } } : {}) },
            Subject: { Data: subject },
          },
        },
        Destination: { ToAddresses: [to] },
        FromEmailAddress: sesFrom,
      }),
    )
    return
  }

  const smtpUrl = process.env.SMTP_URL
  if (smtpUrl) {
    smtp ??= nodemailer.createTransport(smtpUrl)
    await smtp.sendMail({ from: process.env.EMAIL_FROM || defaultFrom, to, subject, text, html })
    return
  }

  console.info(`[email] To: ${to}\nSubject: ${subject}\n\n${text}\n`)
}

/** Auth emails are sent without awaiting, so response time doesn't reveal whether an account exists. */
export function sendEmailInBackground(email: Email): void {
  sendEmail(email).catch((error: unknown) => console.error('[email] send failed', error))
}
