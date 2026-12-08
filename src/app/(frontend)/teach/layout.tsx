import { AppShell } from '@/components/shell/app-shell'
import { shellProps } from '@/components/shell/shell-props'
import { requireTeacher } from '@/lms/viewer'

/** The instructor workspace: for people who teach at least one course. */
export default async function TeachLayout({ children }: { children: React.ReactNode }) {
  const viewer = await requireTeacher()
  return (
    <AppShell role="instructor" {...shellProps(viewer)}>
      {children}
    </AppShell>
  )
}
