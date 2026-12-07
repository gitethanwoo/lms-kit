import Link from 'next/link'
import { redirect } from 'next/navigation'

import { getCurrentUser } from '@/auth/current-user'
import { safeReturnTo } from '@/auth/returnTo'
import { AuthCard } from '@/components/auth/auth-card'
import { SignInForm } from '@/components/auth/auth-forms'

export const metadata = { title: 'Sign in · Folio' }

type Props = { searchParams: Promise<{ returnTo?: string }> }

export default async function SignInPage({ searchParams }: Props) {
  const returnTo = safeReturnTo((await searchParams).returnTo)
  if (await getCurrentUser()) redirect(returnTo)

  const signUpHref = `/sign-up?returnTo=${encodeURIComponent(returnTo)}`
  return (
    <AuthCard
      footer={
        <span>
          New to Folio?{' '}
          <Link className="text-foreground underline-offset-4 hover:underline" href={signUpHref}>
            Create an account
          </Link>
        </span>
      }
      title="Sign in"
    >
      <SignInForm returnTo={returnTo} />
    </AuthCard>
  )
}
