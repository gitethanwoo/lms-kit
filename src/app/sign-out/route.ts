import { signOut } from '@workos-inc/authkit-nextjs'

export async function GET() {
  await signOut({ returnTo: process.env.NEXT_PUBLIC_SERVER_URL || undefined })
}
