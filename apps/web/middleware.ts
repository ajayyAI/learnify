import { type NextRequest, NextResponse } from 'next/server';
import { getSession } from './app/actions/auth/session';

const publicPaths = ['/signin', '/signup', '/reset-password', '/verify-email'];
const adminRoles = ['ADMIN'];
const instructorRoles = ['INSTRUCTOR'];

export default async function middleware(req: NextRequest) {
  const session = await getSession();
  const { pathname } = req.nextUrl;

  // Check if the current path is an auth page
  const isAuthPage = publicPaths.some((path) => pathname.startsWith(path));
  // Check if the current path is an admin page
  const isAdminPage = pathname.startsWith('/admin');
  // Check if the current path is an instructor page
  const isInstructorPage = pathname.startsWith('/instructor');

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

  // Check for admin access
  if (
    isAdminPage &&
    (!session?.user?.role || !adminRoles.includes(session.user.role))
  ) {
    return NextResponse.redirect(new URL('/', req.url));
  }

  // Check for instructor access
  if (
    isInstructorPage &&
    (!session?.user?.role || !instructorRoles.includes(session.user.role))
  ) {
    return NextResponse.redirect(new URL('/', req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Admin routes
    '/admin/:path*',
    // Instructor routes
    '/instructor/:path*',
    // Protected routes requiring authentication
    '/contact/:path*',
    // Auth routes that should redirect if user is already logged in
    '/signin/:path*',
    '/signup/:path*',
    '/reset-password/:path*',
    '/verify-email/:path*',
  ],
};
