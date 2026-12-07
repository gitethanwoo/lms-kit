import Link from 'next/link'
import React from 'react'

import { getCurrentUser } from '@/auth/current-user'
import { buttonVariants } from '@/components/ui/button'

export default async function HomePage() {
  const user = await getCurrentUser()

  return (
    <div className="mx-auto flex min-h-svh max-w-xl flex-col justify-center gap-6 px-6">
      <h1 className="text-5xl font-semibold tracking-tight">Folio</h1>
      {user ? (
        <>
          <p className="text-muted-foreground">Signed in as {user.email}</p>
          <div className="flex gap-2">
            {user.role !== 'learner' && (
              <Link className={buttonVariants({ size: 'lg' })} href="/admin">
                Open admin
              </Link>
            )}
            <a className={buttonVariants({ size: 'lg', variant: 'outline' })} href="/sign-out">
              Sign out
            </a>
          </div>
        </>
      ) : (
        <div className="flex gap-2">
          <Link className={buttonVariants({ size: 'lg' })} href="/sign-in">
            Sign in
          </Link>
          <Link className={buttonVariants({ size: 'lg', variant: 'outline' })} href="/sign-up">
            Create an account
          </Link>
        </div>
      )}
    </div>
  )
}
