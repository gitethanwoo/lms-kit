'use client'

import {
  ChevronDownIcon,
  ChevronLeftIcon,
  LayoutGridIcon,
  LogOutIcon,
  RepeatIcon,
  UserRoundIcon,
} from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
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

import { useShell } from './app-shell'
import { workspaces } from './workspace'

export type Crumb = { label: string; href?: string }

/**
 * The page's top bar: breadcrumb on the left, account on the right. Each page
 * renders one, first. Visitors see Sign in instead of the account control.
 */
export function Topbar({ crumbs }: { crumbs: Crumb[] }) {
  const { viewer } = useShell()
  const pathname = usePathname()
  // Phones show only the current crumb, so the one above it becomes a back link.
  const parent = crumbs
    .slice(0, -1)
    .reverse()
    .find((crumb) => crumb.href)
  return (
    <header className="sticky top-0 z-10 flex h-(--topbar-height) shrink-0 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur supports-backdrop-filter:bg-background/80 lg:px-8">
      {parent?.href && (
        <Link
          href={parent.href}
          aria-label={`Back to ${parent.label}`}
          className={buttonVariants({
            variant: 'ghost',
            size: 'icon',
            className: '-ml-2 sm:hidden',
          })}
        >
          <ChevronLeftIcon />
        </Link>
      )}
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
                    <BreadcrumbLink render={<Link href={crumb.href} />}>
                      {crumb.label}
                    </BreadcrumbLink>
                  )}
                </BreadcrumbItem>
                {!last && <BreadcrumbSeparator className="hidden sm:inline-flex" />}
              </React.Fragment>
            )
          })}
        </BreadcrumbList>
      </Breadcrumb>
      {!viewer ? (
        <Link
          href={`/sign-in?returnTo=${encodeURIComponent(pathname)}`}
          className={buttonVariants({ variant: 'outline' })}
        >
          Sign in
        </Link>
      ) : (
        <AccountMenu />
      )}
    </header>
  )
}

function AccountMenu() {
  const { role, viewer, canTeach, demoPeople } = useShell()
  const pathname = usePathname()
  const workspace = workspaces[role]
  if (!viewer) return null
  const canSwitch = role === 'instructor' || canTeach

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
        {canSwitch && (
          <DropdownMenuItem render={<Link href={workspace.switchTo.href} />}>
            <RepeatIcon />
            {workspace.switchTo.label}
          </DropdownMenuItem>
        )}
        {demoPeople && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel>Demo: sign in as</DropdownMenuLabel>
              {demoPeople
                .filter((person) => person.name !== viewer.name)
                .map((person) => (
                  <DropdownMenuItem
                    key={person.key}
                    render={
                      <Link
                        prefetch={false}
                        href={`/demo?${new URLSearchParams({ as: person.key, to: pathname }).toString()}`}
                      />
                    }
                  >
                    <UserRoundIcon />
                    {person.name}
                  </DropdownMenuItem>
                ))}
            </DropdownMenuGroup>
            <DropdownMenuItem render={<Link href="/screens" />}>
              <LayoutGridIcon />
              Screen index
            </DropdownMenuItem>
          </>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link prefetch={false} href="/sign-out" />}>
          <LogOutIcon />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
