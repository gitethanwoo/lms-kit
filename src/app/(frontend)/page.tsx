import { headers as getHeaders } from 'next/headers.js'
import Link from 'next/link'
import { getPayload } from 'payload'
import React from 'react'

import { buttonVariants } from '@/components/ui/button'
import config from '@/payload.config'

export default async function HomePage() {
  const headers = await getHeaders()
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers })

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
        <div>
          <a className={buttonVariants({ size: 'lg' })} href="/sign-in">
            Sign in
          </a>
        </div>
      )}
    </div>
  )
}
