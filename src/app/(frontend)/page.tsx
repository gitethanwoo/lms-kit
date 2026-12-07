import { headers as getHeaders } from 'next/headers.js'
import Link from 'next/link'
import { getPayload } from 'payload'
import React from 'react'

import config from '@/payload.config'
import './styles.css'

export default async function HomePage() {
  const headers = await getHeaders()
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers })

  return (
    <div className="home">
      <div className="content">
        <h1>Folio</h1>
        {user ? (
          <>
            <p>Signed in as {user.email}</p>
            <div className="links">
              {user.role !== 'learner' && (
                <Link className="admin" href="/admin">
                  Open admin
                </Link>
              )}
              <a className="docs" href="/sign-out">
                Sign out
              </a>
            </div>
          </>
        ) : (
          <div className="links">
            <a className="admin" href="/sign-in">
              Sign in
            </a>
          </div>
        )}
      </div>
    </div>
  )
}
