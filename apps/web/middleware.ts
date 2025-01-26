import { cookies } from 'next/headers';
import { type NextRequest, NextResponse } from 'next/server';
import { verifySessionToken } from './app/(server)/actions/auth/session';
import { SESSION_CONFIG } from './lib/config/session';

const authPaths = ['/signin', '/signup', '/reset-password', '/verify-email'];
const protectedPaths = ['/contact', '/admin', '/dashboard'];
const adminPaths = ['/admin'];

const adminRoles = new Set(['ADMIN']);
const API_PREFIX = '/api/';

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
export default async function middleware(req: NextRequest) {
  try {
    const { pathname } = req.nextUrl;
    const isApiRoute = pathname.startsWith(API_PREFIX);
    const response = NextResponse.next();

    // Skip middleware for static assets and public files
    if (shouldSkipMiddleware(pathname)) {
      return response;
    }

    const cookieStore = cookies();
    const sessionToken = (await cookieStore).get(
      SESSION_CONFIG.COOKIE_OPTIONS.name
    )?.value;

    // Check if the user is authenticated
    // biome-ignore lint/suspicious/noEvolvingTypes: <explanation>
    let session = null;
    if (sessionToken) {
      try {
        session = await verifySessionToken(sessionToken);
      } catch (error) {
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.error('Session verification error:', error);
        return handleInvalidSession(req, isApiRoute, pathname);
      }
    }

    // Handle protected paths
    if (protectedPaths.some((path) => pathname.startsWith(path))) {
      if (!session?.user) {
        return handleUnauthenticated(req, isApiRoute, pathname);
      }

      // Additional check for admin paths
      if (
        adminPaths.some((path) => pathname.startsWith(path)) &&
        !adminRoles.has(session.user.role)
      ) {
        return isApiRoute
          ? NextResponse.json({ error: 'Forbidden' }, { status: 403 })
          : NextResponse.redirect(new URL('/', req.url));
      }

      return response;
    }

    // Redirect authenticated users away from auth pages
    if (session?.user && authPaths.some((path) => pathname.startsWith(path))) {
      return isApiRoute
        ? NextResponse.json({ error: 'Already authenticated' }, { status: 400 })
        : NextResponse.redirect(new URL('/', req.url));
    }

    // Allow all other public paths
    return response;
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: <explanation>
    console.error('Middleware error:', error);
    return new NextResponse(null, {
      status: 500,
      headers: { 'Content-Type': 'text/plain' },
    });
  }
}

function handleUnauthenticated(
  req: NextRequest,
  isApiRoute: boolean,
  pathname: string
) {
  // Allow public assets and API routes
  if (isPublicAsset(pathname)) {
    return NextResponse.next();
  }

  if (isApiRoute) {
    return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  }

  const signInUrl = new URL('/signin', req.url);
  signInUrl.searchParams.set('redirectTo', pathname);
  return NextResponse.redirect(signInUrl);
}

function handleInvalidSession(
  req: NextRequest,
  isApiRoute: boolean,
  pathname: string
) {
  const response = handleUnauthenticated(req, isApiRoute, pathname);

  response.cookies.set({
    name: SESSION_CONFIG.COOKIE_OPTIONS.name,
    value: '',
    path: '/',
    expires: new Date(0),
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
  });

  return response;
}

function shouldSkipMiddleware(pathname: string): boolean {
  return !!pathname.match(
    // biome-ignore lint/performance/useTopLevelRegex: <explanation>
    /(\.(svg|png|jpg|jpeg|ico|css|js|woff2|woff|ttf)$)|(_next\/static|_next\/image|api\/auth\/)/
  );
}

function isPublicAsset(pathname: string): boolean {
  // biome-ignore lint/performance/useTopLevelRegex: <explanation>
  return !!pathname.match(/\.(svg|png|jpg|jpeg|ico|css|js|woff2|woff|ttf)$/);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|_next/data|favicon\\.ico|ingest|api/auth/|.*\\.(?:svg|png|jpg|jpeg|ico|css|js|woff2|woff|ttf)$).*)',
  ],
};
