import Link from 'next/link'
import { redirect } from 'next/navigation'

import { getCurrentUser } from '@/auth/current-user'
import { safeReturnTo } from '@/auth/returnTo'
import { AuthCard } from '@/components/auth/auth-card'
import { SignUpForm } from '@/components/auth/auth-forms'

export const metadata = { title: 'Create an account · Folio' }

type Props = { searchParams: Promise<{ returnTo?: string }> }

export default async function SignUpPage({ searchParams }: Props) {
  const returnTo = safeReturnTo((await searchParams).returnTo)
  if (await getCurrentUser()) redirect(returnTo)

  const signInHref = `/sign-in?returnTo=${encodeURIComponent(returnTo)}`
  return (
    <AuthCard
      footer={
        <span>
          Already have an account?{' '}
          <Link className="text-foreground underline-offset-4 hover:underline" href={signInHref}>
            Sign in
          </Link>
        </span>
      }
      title="Create an account"
    >
      <SignUpForm returnTo={returnTo} />
    </AuthCard>
  )
}
