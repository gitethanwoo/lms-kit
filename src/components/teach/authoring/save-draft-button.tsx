'use client'

import * as React from 'react'

import { SaveState } from '@/components/lms/status-badge'
import { Button } from '@/components/ui/button'

/** Primary "save draft" action that confirms in words beside itself. */
export function SaveDraftButton({ children, savedLabel = 'Draft saved' }: { children: React.ReactNode; savedLabel?: string }) {
  const [saved, setSaved] = React.useState(false)
  return (
    <>
      {saved && <SaveState>{savedLabel}</SaveState>}
      <Button size="lg" onClick={() => setSaved(true)}>
        {children}
      </Button>
    </>
  )
}
