'use client'

import { CheckIcon, ClockIcon, PauseIcon } from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'

import { Notice } from '@/components/lms/notice'
import { Button, buttonVariants } from '@/components/ui/button'

/**
 * Connection state for a draft submission. Follows the browser's online
 * status; `simulateOffline` starts offline so the recovery state can be
 * reviewed (screen 29). Retry restores the simulated connection.
 */
type Connection = { offline: boolean; restored: boolean; retry: () => void }

const ConnectionContext = React.createContext<Connection>({
  offline: false,
  restored: false,
  retry: () => {},
})

export function ConnectionProvider({
  simulateOffline = false,
  children,
}: {
  simulateOffline?: boolean
  children: React.ReactNode
}) {
  const [simulated, setSimulated] = React.useState(simulateOffline)
  const [browserOffline, setBrowserOffline] = React.useState(false)
  const [restored, setRestored] = React.useState(false)

  React.useEffect(() => {
    const update = () => {
      const offline = !navigator.onLine
      setBrowserOffline((was) => {
        if (was && !offline) setRestored(true)
        return offline
      })
    }
    update()
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])

  const retry = React.useCallback(() => {
    if (navigator.onLine) {
      setSimulated(false)
      setBrowserOffline(false)
      setRestored(true)
    }
  }, [])

  const value = React.useMemo(
    () => ({ offline: simulated || browserOffline, restored, retry }),
    [simulated, browserOffline, restored, retry],
  )

  return <ConnectionContext value={value}>{children}</ConnectionContext>
}

export function ConnectionNotice() {
  const { offline, restored } = React.useContext(ConnectionContext)
  if (offline) {
    return (
      <Notice tone="offline" title="You’re offline" live>
        Your draft is saved on this device.
      </Notice>
    )
  }
  if (restored)
    return <Notice tone="success" title="Connection restored. Your draft is saved." live />
  return null
}

/** Draft status beside the attachment: one line online, the full stack offline. */
export function DraftStatus({ savedLabel }: { savedLabel: string }) {
  const { offline } = React.useContext(ConnectionContext)
  if (!offline) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <CheckIcon aria-hidden className="size-3.5" />
        {savedLabel}
      </span>
    )
  }
  return (
    <ul className="flex flex-col gap-1">
      <li className="flex items-center gap-2">
        <CheckIcon aria-hidden className="size-3.5" />
        Draft saved on this device
      </li>
      <li className="flex items-center gap-2">
        <PauseIcon aria-hidden className="size-3.5" />
        Upload paused
      </li>
      <li className="flex items-center gap-2">
        <ClockIcon aria-hidden className="size-3.5" />
        Submission pending
      </li>
    </ul>
  )
}

/** The page's primary action: submit online, retry when offline. */
export function SubmitOrRetry({
  submitHref,
  submitLabel,
}: {
  submitHref: string
  submitLabel: string
}) {
  const { offline, retry } = React.useContext(ConnectionContext)
  if (offline) {
    return (
      <Button size="lg" onClick={retry}>
        Retry connection
      </Button>
    )
  }
  return (
    <Link href={submitHref} className={buttonVariants({ size: 'lg' })}>
      {submitLabel}
    </Link>
  )
}
