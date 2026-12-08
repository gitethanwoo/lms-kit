'use client'

import * as React from 'react'
import { toast } from 'sonner'

/**
 * A confirmation that shows once as a toast: "Published", "You're enrolled".
 * Server pages render it after a redirect; `clear` names the query parameters
 * that carried it, which are dropped from the address so a reload doesn't
 * repeat it.
 */
export function Flash({
  title,
  description,
  clear = [],
}: {
  title: string
  description?: string
  clear?: string[]
}) {
  const clearKey = clear.join(',')
  React.useEffect(() => {
    // The id keeps a double-run effect (or a re-render) from stacking copies.
    toast.success(title, { id: title, description })
    if (!clearKey) return
    const url = new URL(window.location.href)
    for (const key of clearKey.split(',')) url.searchParams.delete(key)
    window.history.replaceState(window.history.state, '', url)
  }, [title, description, clearKey])
  return null
}
