import { NextResponse, type NextRequest } from 'next/server';
import { getSessionCookie } from 'better-auth/cookies';

// Optimistic gate for the signed-in app: no session cookie → sign-in page,
// remembering where the user was headed. Pages still verify the session
// server-side (lib/session.ts); this only saves a round-trip.
export function proxy(request: NextRequest) {
  if (getSessionCookie(request)) return NextResponse.next();
  const url = new URL('/sign-in', request.url);
  url.searchParams.set('next', request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/opportunities/:path*',
    '/post/:path*',
    '/postings/:path*',
    '/work/:path*',
    '/messages/:path*',
    '/lawyers/:path*',
    '/profile/:path*',
    '/notifications/:path*',
    '/payments/:path*',
    '/admin/:path*',
  ],
};
