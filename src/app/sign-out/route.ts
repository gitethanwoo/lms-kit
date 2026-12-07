import { signOut } from '@workos-inc/authkit-nextjs'

import { appUrl } from '@/lib/app-url'

export async function GET() {
  await signOut({ returnTo: appUrl('/') })
}
