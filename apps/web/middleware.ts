import { cookies } from 'next/headers';
import { type NextRequest, NextResponse } from 'next/server';
import { verifySessionToken } from './app/actions/auth/session';
import { SESSION_CONFIG } from './lib/config/session';

const publicPaths = ['/signin', '/signup', '/reset-password', '/verify-email'];
const adminRoles = ['ADMIN'];
const instructorRoles = ['INSTRUCTOR'];

export default async function middleware(req: NextRequest) {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get(
      SESSION_CONFIG.COOKIE_OPTIONS.name
    )?.value;

    // If there's no session token, treat as unauthenticated
    if (!sessionToken) {
      return handleUnauthenticated(req);
    }

    // biome-ignore lint/suspicious/noImplicitAnyLet: <explanation>
    // biome-ignore lint/suspicious/noEvolvingTypes: <explanation>
    let session;
    try {
      session = await verifySessionToken(sessionToken);
    } catch (error) {
      console.error('Session verification failed:', error);
      // Clear invalid session cookie
      const response = handleUnauthenticated(req);
      response.cookies.delete(SESSION_CONFIG.COOKIE_OPTIONS.name);
      return response;
    }

    // If session verification returned null or undefined, treat as unauthenticated
    if (!session) {
      return handleUnauthenticated(req);
    }

    const { pathname } = req.nextUrl;

    // Check path types
    const isAuthPage = publicPaths.some((path) => pathname.startsWith(path));
    const isAdminPage = pathname.startsWith('/admin');
    const isInstructorPage = pathname.startsWith('/instructor');

    // Handle authenticated user trying to access auth pages
    if (session.user && isAuthPage) {
      return NextResponse.redirect(new URL('/', req.url));
    }

    // Handle role-based access
    if (
      isAdminPage &&
      (!session.user?.role || !adminRoles.includes(session.user.role))
    ) {
      return NextResponse.redirect(new URL('/', req.url));
    }

    if (
      isInstructorPage &&
      (!session.user?.role || !instructorRoles.includes(session.user.role))
    ) {
      return NextResponse.redirect(new URL('/', req.url));
    }

    return NextResponse.next();
  } catch (error) {
    console.error('Middleware error:', error);
    // For any unexpected errors, redirect to error page
    return NextResponse.redirect(new URL('/error', req.url));
  }
}

// Helper function to handle unauthenticated users
function handleUnauthenticated(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isAuthPage = publicPaths.some((path) => pathname.startsWith(path));

  if (!isAuthPage) {
    const signInUrl = new URL('/signin', req.url);
    signInUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/instructor/:path*',
    '/contact/:path*',
    '/signin/:path*',
    '/signup/:path*',
    '/reset-password/:path*',
    '/verify-email/:path*',
    '/((?!_next/static|_next/image|ingest|favicon.ico).*)',
  ],
};
