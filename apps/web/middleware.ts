import { cookies } from 'next/headers';
import { type NextRequest, NextResponse } from 'next/server';
import { verifySessionToken } from './app/(server)/actions/auth/session';
import { SESSION_CONFIG } from './lib/config/session';

const authPaths = ['/signin', '/signup', '/reset-password', '/verify-email'];
const protectedPaths = ['/contact', '/admin', '/dashboard'];
const adminPaths = ['/admin'];

const adminRoles = new Set(['ADMIN']);
const API_PREFIX = '/api/';

function applySecurityHeaders(response: NextResponse) {
  const isDev = process.env.NODE_ENV === 'development';
  const connectSrc = [
    'https://*.trusted.api',
    'https://www.google-analytics.com',
    'https://va.vercel-scripts.com',
    'https://*.amazonaws.com',
    'https://s3.ap-south-1.amazonaws.com',
    'https://*.mux.com',
    'https://stream.mux.com',
    'https://inferred.litix.io',
    'chrome-extension://*',
  ];
  const scriptSrc = [
    "'self'",
    "'unsafe-inline'",
    'https://*.trusted.cdn',
    'https://www.googletagmanager.com',
    'https://va.vercel-scripts.com',
    'https://*.gstatic.com',
    'https://www.gstatic.com',
    'http://www.gstatic.com', // Allow HTTP for development
    'chrome-extension://*', // Allow Chrome extension scripts
  ];

  if (isDev) {
    connectSrc.push(
      'http://localhost:3001',
      'ws://localhost:3001',
      'http://localhost:*',
      'ws://localhost:*'
    );
    scriptSrc.push("'unsafe-eval'");
  }

  const cspHeader = {
    'Content-Security-Policy': [
      "default-src 'self'",
      `script-src ${scriptSrc.join(' ')}`,
      "style-src 'self' 'unsafe-inline'",
      `img-src 'self' data: blob: https://*.amazonaws.com https://*.cloudfront.net https://lh3.googleusercontent.com https://*.mux.com https://image.mux.com`,
      "media-src 'self' blob: https://*.mux.com",
      "font-src 'self'",
      `connect-src 'self' ${connectSrc.join(' ')}`,
      "frame-src 'self' https://*.gstatic.com chrome-extension://*",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      isDev ? '' : 'upgrade-insecure-requests',
    ]
      .filter(Boolean)
      .join('; '),
  };

  const securityHeaders = {
    'X-DNS-Prefetch-Control': 'on',
    'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
    'X-Frame-Options': 'DENY',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-XSS-Protection': '1; mode=block',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  };

  Object.entries({ ...securityHeaders, ...cspHeader }).forEach(
    ([key, value]) => {
      response.headers.set(key, value);
    }
  );

  return response;
}

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
export default async function middleware(req: NextRequest) {
  try {
    const { pathname } = req.nextUrl;
    const isApiRoute = pathname.startsWith(API_PREFIX);
    let response: NextResponse;

    if (shouldSkipMiddleware(pathname)) {
      response = NextResponse.next();
      applySecurityHeaders(response);
      return response;
    }

    const cookieStore = cookies();
    const sessionToken = (await cookieStore).get(
      SESSION_CONFIG.COOKIE_OPTIONS.name
    )?.value;

    // biome-ignore lint/suspicious/noEvolvingTypes: <explanation>
    let session = null;
    if (sessionToken) {
      try {
        session = await verifySessionToken(sessionToken);
      } catch (error) {
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.error('Session verification error:', error);
        response = handleInvalidSession(req, isApiRoute, pathname);
        applySecurityHeaders(response);
        return response;
      }
    }

    if (protectedPaths.some((path) => pathname.startsWith(path))) {
      if (!session?.user) {
        response = handleUnauthenticated(req, isApiRoute, pathname);
        applySecurityHeaders(response);
        return response;
      }

      if (
        adminPaths.some((path) => pathname.startsWith(path)) &&
        !adminRoles.has(session.user.role)
      ) {
        response = isApiRoute
          ? NextResponse.json({ error: 'Forbidden' }, { status: 403 })
          : NextResponse.redirect(new URL('/', req.url));
        applySecurityHeaders(response);
        return response;
      }

      response = NextResponse.next();
      applySecurityHeaders(response);
      return response;
    }

    if (session?.user && authPaths.some((path) => pathname.startsWith(path))) {
      response = isApiRoute
        ? NextResponse.json({ error: 'Already authenticated' }, { status: 400 })
        : NextResponse.redirect(new URL('/', req.url));
      applySecurityHeaders(response);
      return response;
    }

    response = NextResponse.next();
    applySecurityHeaders(response);
    return response;
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: <explanation>
    console.error('Middleware error:', error);
    const response = new NextResponse(null, {
      status: 500,
      headers: { 'Content-Type': 'text/plain' },
    });
    applySecurityHeaders(response);
    return response;
  }
}

function handleUnauthenticated(
  req: NextRequest,
  isApiRoute: boolean,
  pathname: string
) {
  if (isPublicAsset(pathname)) {
    const response = NextResponse.next();
    applySecurityHeaders(response);
    return response;
  }

  if (isApiRoute) {
    const response = NextResponse.json(
      { error: 'Unauthenticated' },
      { status: 401 }
    );
    applySecurityHeaders(response);
    return response;
  }

  const signInUrl = new URL('/signin', req.url);
  signInUrl.searchParams.set('redirectTo', pathname);
  const response = NextResponse.redirect(signInUrl);
  applySecurityHeaders(response);
  return response;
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
