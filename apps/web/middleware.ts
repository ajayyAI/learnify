import { type NextRequest, NextResponse } from 'next/server';
import { getSession } from './app/actions/auth/session';

const publicPaths = ['/signin', '/signup', '/reset-password', '/verify-email'];

export default async function middleware(req: NextRequest) {
  const session = await getSession();
  const { pathname } = req.nextUrl;

  // Check if the current path is an auth page
  const isAuthPage = publicPaths.some((path) => pathname.startsWith(path));

  // If user is logged in and trying to access auth pages, redirect to home
  if (session?.user && isAuthPage) {
    return NextResponse.redirect(new URL('/', req.url));
  }

  // If user is not logged in and trying to access protected routes, redirect to signin
  if (!session?.user && !isAuthPage) {
    const signInUrl = new URL('/signin', req.url);
    signInUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Protected routes that require authentication
    '/admin/:path*',
    '/contact/:path*',
    // Auth routes that should redirect if user is already logged in
    '/signin/:path*',
    '/signup/:path*',
    '/reset-password/:path*',
    '/verify-email/:path*',
  ],
};
