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

import { FolioMark } from './folio-mark'
import { workspaces, type NavItem } from './workspace'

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
        <SidebarInset className="min-w-0">{children}</SidebarInset>
      </SidebarProvider>
    </ShellContext>
  )
}
