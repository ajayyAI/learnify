import { type NextRequest, NextResponse } from 'next/server';
import { getSession } from './app/actions/auth/session';

export default async function middleware(req: NextRequest) {
  const session = await getSession();

  if (!session?.user) {
    return NextResponse.redirect(new URL('/signin', req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/contact/:path*'],
};
