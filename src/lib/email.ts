import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2'

type Email = { subject: string; text: string; to: string }

let client: SESv2Client | undefined

/**
 * Sends through SES when SES_FROM_ADDRESS is set (it is on AWS once a domain is
 * configured). Without it, the email is printed to the server log, which is how
 * verification and reset links reach you in local development.
 */
export async function sendEmail({ subject, text, to }: Email): Promise<void> {
  const from = process.env.SES_FROM_ADDRESS
  if (!from) {
    console.info(`[email] To: ${to}\nSubject: ${subject}\n\n${text}\n`)
    return
  }

  client ??= new SESv2Client({ region: process.env.AWS_REGION })
  await client.send(
    new SendEmailCommand({
      Content: {
        Simple: { Body: { Text: { Data: text } }, Subject: { Data: subject } },
      },
      Destination: { ToAddresses: [to] },
      FromEmailAddress: from,
    }),
  )
}

/** Auth emails are sent without awaiting, so response time doesn't reveal whether an account exists. */
export function sendEmailInBackground(email: Email): void {
  sendEmail(email).catch((error: unknown) => console.error('[email] send failed', error))
}
