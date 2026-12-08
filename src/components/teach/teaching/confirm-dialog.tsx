'use client'

import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@ui-sdk/react/alert-dialog'

import { buttonVariants } from '@/components/ui/button'

import type { ActionState } from './action-state'

/**
 * Ask before something that can't be undone from here. `onConfirm` runs a
 * server action; the dialog stays open with its error until it succeeds.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmLabel: string
  onConfirm: () => Promise<ActionState>
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange} pendingAnnouncement="Working">
      <AlertDialogBackdrop className="fixed inset-0 z-50 bg-black/10 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 supports-backdrop-filter:backdrop-blur-xs" />
      <AlertDialogContent className="fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col gap-5 rounded-xl bg-popover p-6 text-sm text-popover-foreground shadow-lg ring-1 ring-foreground/10 transition duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0">
        <div className="flex flex-col gap-1.5">
          <AlertDialogTitle className="text-base font-semibold">{title}</AlertDialogTitle>
          <AlertDialogDescription className="text-muted-foreground">
            {description}
          </AlertDialogDescription>
        </div>
        <AlertDialogClose
          value="confirm"
          action={async () => {
            const result = await onConfirm()
            if (result?.error) throw new Error(result.error)
          }}
          render={(props, state) => (
            <div className="flex flex-col gap-3">
              {state.error instanceof Error && (
                <p role="alert" className="text-sm text-destructive">
                  {state.error.message}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <AlertDialogClose className={buttonVariants({ variant: 'outline' })}>
                  Cancel
                </AlertDialogClose>
                <button
                  {...props}
                  className={buttonVariants({ variant: 'destructive' })}
                >
                  {state.pending ? 'Working…' : confirmLabel}
                </button>
              </div>
            </div>
          )}
        />
      </AlertDialogContent>
    </AlertDialog>
  )
}
