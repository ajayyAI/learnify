import { type NextRequest, NextResponse } from 'next/server';

const authRoutes = [
  '/sign-in',
  '/sign-up',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
];

const protectedRoutes = ['/profile', '/settings', '/enrolled-courses'];

export async function middleware(request: NextRequest) {
  try {
    const session = request.headers.get('cookie') || '';
    const path = request.nextUrl.pathname;
    const isAuthRoute = authRoutes.some((route) => path.startsWith(route));
    const isProtectedRoute = protectedRoutes.some((route) =>
      path.startsWith(route)
    );

    if (isAuthRoute && session) {
      return NextResponse.redirect(new URL('/', request.url));
    }

    if (isProtectedRoute && !session) {
      const loginUrl = new URL('/sign-in', request.url);
      return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
  } catch (_error) {
    return NextResponse.redirect(new URL('/', request.url));
  }
}

export const config = {
  matcher: [
    // Exclude _next internals and static file extensions (unless in query)
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
};
