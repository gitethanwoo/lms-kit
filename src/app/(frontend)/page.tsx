import { redirect } from 'next/navigation'

import { canTeach, getViewer } from '@/lms/viewer'

/** Send people to their workspace. */
export default async function HomePage() {
  const viewer = await getViewer()
  if (!viewer) redirect('/discover')
  redirect(canTeach(viewer) ? '/teach/courses' : '/learning')
}
