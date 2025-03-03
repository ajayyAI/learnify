import { type NextRequest, NextResponse } from 'next/server';

const authRoutes = [
  '/sign-in',
  '/sign-up',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
];

const protectedRoutes = ['/profile', '/enrolled-courses', '/course'];

export async function middleware(request: NextRequest) {
  try {
    const cookies = request.cookies;
    const path = request.nextUrl.pathname;
    const isAuthRoute = authRoutes.some((route) => path.startsWith(route));
    const isProtectedRoute = protectedRoutes.some((route) =>
      path.startsWith(route)
    );

    const hasValidSession = cookies.has('learnify.session_token');
    if (isAuthRoute && hasValidSession) {
      return NextResponse.redirect(new URL('/', request.url));
    }

    if (isProtectedRoute && !hasValidSession) {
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
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
};
