import Link from 'next/link'

import { AuthCard } from '@/components/auth/auth-card'
import { ForgotPasswordForm } from '@/components/auth/auth-forms'

export const metadata = { title: 'Reset your password · Folio' }

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      description="We'll email you a link to choose a new one."
      footer={
        <Link className="text-foreground underline-offset-4 hover:underline" href="/sign-in">
          Back to sign in
        </Link>
      }
      title="Reset your password"
    >
      <ForgotPasswordForm />
    </AuthCard>
  )
}
