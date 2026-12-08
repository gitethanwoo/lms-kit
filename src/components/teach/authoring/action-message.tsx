'use client'

import * as React from 'react'
import { toast } from 'sonner'

import { Notice } from '@/components/lms/notice'

import type { ActionState } from './action-state'

/**
 * What the last save did, in words. An error stays on the page until it's
 * fixed; a confirmation shows once as a toast. Hidden while a save is running,
 * so an old message never reads as the new one.
 */
export function ActionMessage({
  state,
  pending,
  className,
}: {
  state: ActionState
  pending?: boolean
  className?: string
}) {
  // Each save returns a new state object, so the same message toasts again.
  React.useEffect(() => {
    if (state.message && !state.error) toast.success(state.message, { id: state.message })
  }, [state])

  if (pending) {
    return (
      <span role="status" className="text-sm text-muted-foreground">
        Saving…
      </span>
    )
  }
  if (state.error) {
    return <Notice tone="warning" live title={state.error} className={className} />
  }
  return null
}
