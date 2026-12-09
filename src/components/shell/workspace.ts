import {
  BookOpenIcon,
  ClipboardListIcon,
  CompassIcon,
  GraduationCapIcon,
  InboxIcon,
  MegaphoneIcon,
  MessageSquareTextIcon,
  SheetIcon,
  UsersIcon,
  type LucideIcon,
} from 'lucide-react'

import type { Role } from '@/lms/types'

export type NavItem = {
  title: string
  href: string
  icon: LucideIcon
  /** A shorter label for the phone tab bar, when the title doesn't fit. */
  shortTitle?: string
  /** Other path prefixes that select this item. */
  matches?: string[]
}

export type Workspace = {
  role: Role
  label: string
  home: string
  nav: NavItem[]
  /** Where the account menu's switch link goes. */
  switchTo: { label: string; href: string }
}

export const workspaces: Record<Role, Workspace> = {
  instructor: {
    role: 'instructor',
    label: 'Instructor workspace',
    home: '/teach/courses',
    nav: [
      { title: 'Courses', href: '/teach/courses', icon: BookOpenIcon },
      { title: 'Submissions', href: '/teach/submissions', icon: InboxIcon },
      { title: 'Gradebook', href: '/teach/gradebook', icon: SheetIcon },
      { title: 'People', href: '/teach/people', icon: UsersIcon },
      {
        title: 'Announcements',
        shortTitle: 'Updates',
        href: '/teach/announcements',
        icon: MegaphoneIcon,
      },
    ],
    switchTo: { label: 'Open learning workspace', href: '/learning' },
  },
  learner: {
    role: 'learner',
    label: 'Learning workspace',
    home: '/learning',
    nav: [
      { title: 'Discover', href: '/discover', icon: CompassIcon },
      { title: 'My learning', href: '/learning', icon: GraduationCapIcon },
      { title: 'Assignments', href: '/assignments', icon: ClipboardListIcon },
      { title: 'Feedback', href: '/feedback', icon: MessageSquareTextIcon },
    ],
    switchTo: { label: 'Open instructor workspace', href: '/teach/courses' },
  },
}
