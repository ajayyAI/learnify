import { initializeSession } from '@/app/(server)/actions/auth/session';
import { CLIENT_CONSTANTS } from '@/lib/constants/client';
import { UserRole as Role } from '@learnify/types';
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const success = searchParams.get('success');

  if (!success) {
    return NextResponse.redirect(
      new URL('/auth/error?error=authentication_failed', req.url)
    );
  }

  // Get tokens from cookies
  const accessToken = req.cookies.get('access_token')?.value;
  const refreshToken = req.cookies.get('refresh_token')?.value;

  if (!accessToken || !refreshToken) {
    return NextResponse.redirect(
      new URL('/auth/error?error=missing_tokens', req.url)
    );
  }

  try {
    // Verify token and get user info from your API
    const response = await fetch(
      `${CLIENT_CONSTANTS.BACKEND_URL}/api/v1/auth/me`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error('Failed to get user info');
    }

    const res = await response.json();
    const user = res.data;

    await initializeSession({
      user: {
        id: user.id,
        name: user.name,
        role: user.role as Role,
        email: user.email,
        image: user.image,
      },
      accessToken,
      refreshToken,
    });

    if (user.role === Role.ADMIN) {
      return NextResponse.redirect(new URL('/admin', req.url));
    }
    return NextResponse.redirect(new URL('/', req.url));
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: <explanation>
    console.error('Authentication error:', error);
    return NextResponse.redirect(
      new URL('/auth/error?error=session_creation_failed', req.url)
    );
  }
}
