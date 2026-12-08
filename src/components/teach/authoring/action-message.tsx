import { Notice } from '@/components/lms/notice'
import { SaveState } from '@/components/lms/status-badge'

import type { ActionState } from './action-state'

/**
 * What the last save did, in words: the error to fix, or a quiet confirmation.
 * Hidden while a save is running, so an old message never reads as the new one.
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
  if (state.message) {
    return (
      <span role="status">
        <SaveState className={className}>{state.message}</SaveState>
      </span>
    )
  }
  return null
}
