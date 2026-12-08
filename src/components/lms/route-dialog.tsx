'use client'

import { useRouter } from 'next/navigation'

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

/** Closing a URL-driven dialog goes back to the page underneath it. */
function useClose(closeHref: string) {
  const router = useRouter()
  return (open: boolean) => {
    if (!open) router.push(closeHref, { scroll: false })
  }
}

/**
 * A dialog whose open state lives in the URL: its route renders the page it
 * sits over, plus this, and closing it navigates to `closeHref`.
 */
export function RouteDialog({
  closeHref,
  title,
  description,
  className,
  children,
}: {
  closeHref: string
  title: React.ReactNode
  description?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <Dialog open onOpenChange={useClose(closeHref)}>
      <DialogContent className={cn('gap-5', className)}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  )
}

/** The confirming variant: a question, what happens, Cancel and the action. */
export function RouteAlertDialog({
  closeHref,
  title,
  description,
  cancelLabel = 'Cancel',
  action,
  children,
}: {
  closeHref: string
  title: React.ReactNode
  description?: React.ReactNode
  cancelLabel?: string
  action: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <AlertDialog open onOpenChange={useClose(closeHref)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description && <AlertDialogDescription>{description}</AlertDialogDescription>}
        </AlertDialogHeader>
        {children}
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="outline" />}>{cancelLabel}</AlertDialogClose>
          {action}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
