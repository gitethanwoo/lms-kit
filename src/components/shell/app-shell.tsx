'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import * as React from 'react'

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from '@/components/ui/sidebar'
import type { Person, Role } from '@/lms/types'
import { cn } from '@/lib/utils'

import { FolioMark } from './folio-mark'
import { workspaces, type NavItem, type Workspace } from './workspace'

type ShellContextValue = {
  role: Role
  /** The signed-in person; null for a visitor. */
  viewer: Person | null
  /** The viewer can open the instructor workspace. */
  canTeach: boolean
  /** Demo people to switch to, when the demo is on. */
  demoPeople?: { key: string; name: string }[]
}

const ShellContext = React.createContext<ShellContextValue | null>(null)

export function useShell() {
  const value = React.useContext(ShellContext)
  if (!value) throw new Error('useShell must be used inside AppShell')
  return value
}

function isActive(pathname: string, item: NavItem) {
  return [item.href, ...(item.matches ?? [])].some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
}

/**
 * The frame every workspace screen sits in: wordmark and global rail on the
 * left, the page (with its own top bar) on the right. Pages render `Topbar`
 * first so each one owns its breadcrumb.
 */
export function AppShell({
  role,
  viewer,
  canTeach,
  demoPeople,
  children,
}: ShellContextValue & { children: React.ReactNode }) {
  const pathname = usePathname()
  const workspace = workspaces[role]

  return (
    <ShellContext value={{ role, viewer, canTeach, demoPeople }}>
      <SidebarProvider>
        <Sidebar collapsible="offcanvas">
          <SidebarHeader className="h-(--topbar-height) shrink-0 justify-center border-b px-4">
            <FolioMark href={workspace.home} />
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup className="pt-4">
              <SidebarGroupLabel>{workspace.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {workspace.nav.map((item) => (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        isActive={isActive(pathname, item)}
                        render={<Link href={item.href} />}
                      >
                        <item.icon />
                        <span>{item.title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
        <SidebarInset className="min-w-0 pb-(--bottom-bar)">{children}</SidebarInset>
        {!focused(pathname) && <BottomNav workspace={workspace} pathname={pathname} />}
      </SidebarProvider>
    </ShellContext>
  )
}

/** Screens that take the whole phone screen, like a quiz in progress. */
function focused(pathname: string) {
  return /^\/learning\/[^/]+\/quizzes\/[^/]+$/.test(pathname)
}

/**
 * On phones the workspace sections sit in a tab bar along the bottom, where a
 * thumb reaches them, instead of behind a menu button.
 */
function BottomNav({ workspace, pathname }: { workspace: Workspace; pathname: string }) {
  return (
    <nav
      aria-label={workspace.label}
      data-slot="bottom-nav"
      className="fixed inset-x-0 bottom-0 z-20 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur supports-backdrop-filter:bg-background/80 md:hidden"
    >
      <ul
        className="grid h-14"
        style={{ gridTemplateColumns: `repeat(${workspace.nav.length}, minmax(0, 1fr))` }}
      >
        {workspace.nav.map((item) => {
          const active = isActive(pathname, item)
          return (
            <li key={item.href} className="min-w-0">
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-full flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium text-muted-foreground outline-none focus-visible:bg-muted',
                  active && 'text-foreground',
                )}
              >
                <item.icon aria-hidden className="size-5" strokeWidth={active ? 2.25 : 1.75} />
                <span className="max-w-full truncate px-1">{item.shortTitle ?? item.title}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
