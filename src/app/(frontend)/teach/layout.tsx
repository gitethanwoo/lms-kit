import { AppShell } from '@/components/shell/app-shell'
import { getPersona } from '@/lms/queries'

export default function TeachLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell role="instructor" viewer={getPersona('instructor')}>
      {children}
    </AppShell>
  )
}
