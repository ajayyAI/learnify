import { type NextRequest, NextResponse } from 'next/server';
import { getSession } from './app/actions/auth/session';

// Routes that require authentication
const protectedRoutes = ['/dashboard', '/profile', '/settings'];

export default async function middleware(req: NextRequest) {
  const session = await getSession();

  // Auth pages that should not be accessible when logged in
  const authPages = ['/signin', '/signup', '/reset-password', '/verify-email'];
  const isAuthPage = authPages.some((page) =>
    req.nextUrl.pathname.startsWith(page)
  );
  const isProtectedRoute = protectedRoutes.some((route) =>
    req.nextUrl.pathname.startsWith(route)
  );

  // If user is logged in and trying to access auth pages, redirect to home
  if (session?.user && isAuthPage) {
    return NextResponse.redirect(new URL('/', req.url));
  }

  // Only check authentication for protected routes
  if (!session?.user && isProtectedRoute) {
    return NextResponse.redirect(new URL('/signin', req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Match auth pages and protected routes
    '/signin/:path*',
    '/signup/:path*',
    '/reset-password/:path*',
    '/verify-email/:path*',
    '/dashboard/:path*',
    '/profile/:path*',
    '/settings/:path*',
  ],
};
