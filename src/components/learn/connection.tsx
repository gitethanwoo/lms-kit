'use client'

import * as React from 'react'
import { toast } from 'sonner'

import { Notice } from '@/components/lms/notice'

/**
 * Connection state for unsent work. Follows the browser's online status;
 * `simulateOffline` starts offline so the recovery state can be reviewed
 * (screen 29). Retry restores the simulated connection.
 */
type Connection = { offline: boolean; restored: boolean; retry: () => void }

const ConnectionContext = React.createContext<Connection>({
  offline: false,
  restored: false,
  retry: () => {},
})

export function useConnection() {
  return React.useContext(ConnectionContext)
}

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
  const { offline, restored } = useConnection()
  // Coming back online is a moment, so it's a toast; being offline is a state.
  React.useEffect(() => {
    if (restored) toast.success('Connection restored. Your draft is saved.')
  }, [restored])
  if (!offline) return null
  return (
    <Notice tone="offline" title="You’re offline" live>
      Your draft is saved on this device.
    </Notice>
  )
}
