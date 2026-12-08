import * as React from 'react'

import { cn } from '@/lib/utils'

/**
 * Layout primitives every screen uses. Typography and spacing for titles and
 * sections live here, so a redesign changes these and not the screens.
 */

/**
 * Every page shares one container, so the title and content start at the same
 * place on every screen. `narrow` keeps a reading column inside it, aligned to
 * the same left edge, rather than a smaller centred container.
 */
export function Page({
  className,
  width = 'default',
  ...props
}: React.ComponentProps<'div'> & { width?: 'default' | 'narrow' }) {
  return (
    <div
      data-slot="page"
      className={cn(
        'mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-10 lg:py-10',
        width === 'narrow' && '*:max-w-3xl',
        className,
      )}
      {...props}
    />
  )
}

export function PageTitle({ className, ...props }: React.ComponentProps<'h1'>) {
  return (
    <h1
      data-slot="page-title"
      className={cn('font-heading text-3xl font-semibold tracking-tight text-balance', className)}
      {...props}
    />
  )
}

/**
 * Title row. `status` sits beside the title (e.g. "Draft saved"),
 * `description` under it, `actions` on the right.
 */
export function PageHeader({
  title,
  description,
  status,
  actions,
  children,
  className,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  status?: React.ReactNode
  actions?: React.ReactNode
  children?: React.ReactNode
  className?: string
}) {
  return (
    <div data-slot="page-header" className={cn('flex flex-col gap-4', className)}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <PageTitle>{title}</PageTitle>
            {status}
          </div>
          {description && <div className="text-base text-muted-foreground">{description}</div>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  )
}

export function Section({
  title,
  description,
  actions,
  children,
  className,
  headingLevel: Heading = 'h2',
}: {
  title?: React.ReactNode
  description?: React.ReactNode
  actions?: React.ReactNode
  children?: React.ReactNode
  className?: string
  headingLevel?: 'h2' | 'h3'
}) {
  return (
    <section data-slot="section" className={cn('flex flex-col gap-3', className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            {title && <Heading className="text-base font-semibold">{title}</Heading>}
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  )
}

/** Bottom action row, separated by a rule. Secondary on the left, primary on the right. */
export function PageActions({
  start,
  children,
  className,
}: {
  start?: React.ReactNode
  children?: React.ReactNode
  className?: string
}) {
  return (
    <div
      data-slot="page-actions"
      className={cn('flex flex-wrap items-center justify-between gap-3 border-t pt-5', className)}
    >
      <div className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">{start}</div>
      <div className="ml-auto flex flex-wrap items-center gap-2">{children}</div>
    </div>
  )
}

/** Two-pane work area: main content and a side panel divided by a rule on large screens. */
export function SplitLayout({
  main,
  aside,
  ratio = 'balanced',
  className,
}: {
  main: React.ReactNode
  aside: React.ReactNode
  ratio?: 'balanced' | 'main' | 'aside'
  className?: string
}) {
  return (
    <div
      className={cn(
        'grid gap-8 lg:gap-0',
        ratio === 'balanced' && 'lg:grid-cols-2',
        ratio === 'main' && 'lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]',
        ratio === 'aside' && 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]',
        className,
      )}
    >
      <div className="min-w-0 lg:pr-8">{main}</div>
      <div className="min-w-0 lg:border-l lg:pl-8">{aside}</div>
    </div>
  )
}
