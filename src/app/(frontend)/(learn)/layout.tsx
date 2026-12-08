import { AppShell } from '@/components/shell/app-shell'
import { shellProps } from '@/components/shell/shell-props'
import { getViewer } from '@/lms/viewer'

/** The learning workspace. Discover is public; every other page signs people in. */
export default async function LearnLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer()
  return (
    <AppShell role="learner" {...shellProps(viewer)}>
      {children}
    </AppShell>
  )
}
