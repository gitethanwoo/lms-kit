import { redirect } from 'next/navigation'

import { getCurrentUser } from '@/auth/current-user'

/** Send people to their workspace. */
export default async function HomePage() {
  const user = await getCurrentUser()
  // Signed-out visitors see the public catalog. (The demo workspaces show a
  // persona instead of the session until the screens read real data.)
  if (!user) redirect('/discover?as=visitor')
  redirect(user.role === 'learner' ? '/learning' : '/teach/courses')
}
