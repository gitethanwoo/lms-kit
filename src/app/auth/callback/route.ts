import { handleAuth } from '@workos-inc/authkit-nextjs'

import { appUrl } from '@/lib/app-url'

export const GET = handleAuth({ baseURL: appUrl(''), returnPathname: '/' })
