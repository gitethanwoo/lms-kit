import { AppShell } from '@/components/shell/app-shell'
import { getPersona } from '@/lms/queries'

export default function LearnLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell role="learner" viewer={getPersona('learner')}>
      {children}
    </AppShell>
  )
}
