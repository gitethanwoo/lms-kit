'use client'

import { useRouter } from 'next/navigation'

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

/**
 * A side sheet whose open state lives in the URL: the page renders it when a
 * query param selects something, and closing it navigates to `closeHref`.
 */
export function RouteSheet({
  closeHref,
  title,
  description,
  children,
}: {
  closeHref: string
  title: React.ReactNode
  description?: React.ReactNode
  children: React.ReactNode
}) {
  const router = useRouter()
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) router.push(closeHref, { scroll: false })
      }}
    >
      <SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetHeader className="border-b pr-12">
          <SheetTitle>{title}</SheetTitle>
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-4">{children}</div>
      </SheetContent>
    </Sheet>
  )
}
