import Link from 'next/link'

import { AuthCard } from '@/components/auth/auth-card'
import { ResetPasswordForm } from '@/components/auth/auth-forms'
import { Alert, AlertDescription } from '@/components/ui/alert'

export const metadata = { title: 'Choose a new password · Folio' }

// Better Auth sends the emailed link here with ?token=..., or ?error=INVALID_TOKEN
// when the link is expired or already used.
type Props = { searchParams: Promise<{ error?: string; token?: string }> }

export default async function ResetPasswordPage({ searchParams }: Props) {
  const { error, token } = await searchParams

  return (
    <AuthCard title="Choose a new password">
      {token && !error ? (
        <ResetPasswordForm token={token} />
      ) : (
        <Alert variant="destructive">
          <AlertDescription>
            This reset link has expired or was already used.{' '}
            <Link className="underline underline-offset-4" href="/forgot-password">
              Send a new one
            </Link>
          </AlertDescription>
        </Alert>
      )}
    </AuthCard>
  )
}
