import { getSessionCookie } from 'better-auth/cookies';
import { type NextRequest, NextResponse } from 'next/server';

const authRoutes = [
  '/sign-in',
  '/sign-up',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
];

const protectedRoutes = [
  '/account',
  '/enrolled-courses',
  '/certificates',
  '/certificates/(.*)',
  '/dashboard',
  '/dashboard/(.*)',
];

export async function middleware(request: NextRequest) {
  try {
    const path = request.nextUrl.pathname;
    const isAuthRoute = authRoutes.some((route) => path.startsWith(route));
    const isProtectedRoute = protectedRoutes.some((route) =>
      path.startsWith(route)
    );

    const sessionCookie = getSessionCookie(request, {
      cookiePrefix: 'learnify',
    });

    if (isProtectedRoute && !sessionCookie) {
      const loginUrl = new URL('/sign-in', request.url);
      const returnUrl = request.nextUrl.pathname + request.nextUrl.search;
      loginUrl.searchParams.set('callbackUrl', returnUrl);
      return NextResponse.redirect(loginUrl);
    }

    if (isAuthRoute && sessionCookie) {
      const callbackUrl = request.nextUrl.searchParams.get('callbackUrl');
      const redirectUrl = callbackUrl || '/';
      return NextResponse.redirect(new URL(redirectUrl, request.url));
    }

    return NextResponse.next();
  } catch (_error) {
    return NextResponse.redirect(new URL('/', request.url));
  }
}

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
};
