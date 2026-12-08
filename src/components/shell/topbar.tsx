'use client'

import { ChevronDownIcon, LayoutGridIcon, LogOutIcon, RepeatIcon } from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'

import { PersonAvatar } from '@/components/lms/person-avatar'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { buttonVariants } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { SidebarTrigger } from '@/components/ui/sidebar'

import { useShell } from './app-shell'
import { workspaces } from './workspace'

export type Crumb = { label: string; href?: string }

/**
 * The page's top bar: breadcrumb on the left, account on the right. Each page
 * renders one, first. `visitor` swaps the account control for Sign in.
 */
export function Topbar({ crumbs, visitor = false }: { crumbs: Crumb[]; visitor?: boolean }) {
  return (
    <header className="sticky top-0 z-10 flex h-(--topbar-height) shrink-0 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur supports-backdrop-filter:bg-background/80 lg:px-8">
      <SidebarTrigger className="-ml-1 md:hidden" />
      <Breadcrumb className="min-w-0 flex-1">
        <BreadcrumbList className="flex-nowrap">
          {crumbs.map((crumb, index) => {
            const last = index === crumbs.length - 1
            return (
              <React.Fragment key={`${crumb.label}-${index}`}>
                <BreadcrumbItem className={last ? 'min-w-0' : 'hidden sm:inline-flex'}>
                  {last || !crumb.href ? (
                    <BreadcrumbPage className="truncate">{crumb.label}</BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink render={<Link href={crumb.href} />}>{crumb.label}</BreadcrumbLink>
                  )}
                </BreadcrumbItem>
                {!last && <BreadcrumbSeparator className="hidden sm:inline-flex" />}
              </React.Fragment>
            )
          })}
        </BreadcrumbList>
      </Breadcrumb>
      {visitor ? (
        <Link href="/sign-in" className={buttonVariants({ variant: 'outline' })}>
          Sign in
        </Link>
      ) : (
        <AccountMenu />
      )}
    </header>
  )
}

function AccountMenu() {
  const { role, viewer } = useShell()
  const workspace = workspaces[role]

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={buttonVariants({ variant: 'ghost', className: 'h-9 gap-2 px-1.5' })}
        aria-label={`Account: ${viewer.name}`}
      >
        <PersonAvatar person={viewer} size="sm" />
        <span className="hidden text-sm font-medium sm:inline">{viewer.name}</span>
        <ChevronDownIcon className="size-4 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{workspace.label}</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuItem render={<Link href={workspace.switchTo.href} />}>
          <RepeatIcon />
          {workspace.switchTo.label}
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/screens" />}>
          <LayoutGridIcon />
          Screen index
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<a href="/sign-out" />}>
          <LogOutIcon />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
