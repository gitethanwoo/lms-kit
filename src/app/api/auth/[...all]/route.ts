import { toNextJsHandler } from 'better-auth/next-js'

import { getAuth } from '@/auth/auth'

// Better Auth's endpoints. This static `auth` segment takes precedence over Payload's
// catch-all at /api/[...slug], so the two never collide.
export const GET = (request: Request) => toNextJsHandler(getAuth()).GET(request)
export const POST = (request: Request) => toNextJsHandler(getAuth()).POST(request)
