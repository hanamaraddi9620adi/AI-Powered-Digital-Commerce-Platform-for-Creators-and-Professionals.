import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

/**
 * Next.js 16 renamed the `middleware` convention to `proxy`, and it now always
 * runs on the Node.js runtime.
 *
 * This is a cheap first pass only: it bounces requests that carry no session
 * cookie at all, so signed-out visitors never pay for a dashboard render. It
 * deliberately does not try to validate the session — a cookie's presence
 * proves nothing. Every protected page and API route still resolves the real
 * session and entitlements server-side, and those checks are the actual
 * security boundary.
 */
const PROTECTED = ['/dashboard', '/admin']

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  const needsAuth = PROTECTED.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )

  if (!needsAuth) return NextResponse.next()

  if (request.cookies.has('cf_session')) return NextResponse.next()

  const login = new URL('/login', request.url)
  login.searchParams.set('next', pathname)
  return NextResponse.redirect(login)
}

export const config = {
  // Skip static assets and the Next internals so styles and images are never
  // caught by the redirect above.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|svg|webp)$).*)'],
}
