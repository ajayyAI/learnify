import { createSession } from '@/app/actions/auth/session';
import type { Role } from '@learnify/types/src/auth/types';
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);

  const tokensStr = searchParams.get('tokens');
  const userStr = searchParams.get('user');

  if (!tokensStr || !userStr) {
    return NextResponse.json(
      { error: 'Google OAuth Failed: Missing tokens or user data' },
      { status: 400 }
    );
  }

  try {
    const tokens = JSON.parse(tokensStr);
    const user = JSON.parse(userStr);

    await createSession({
      user: {
        id: user.id,
        name: user.name,
        role: user.role as Role,
      },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });

    return NextResponse.redirect(new URL('/', req.url));
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: <explanation>
    console.error('Failed to parse OAuth data:', error);
    return NextResponse.json(
      { error: 'Google OAuth Failed: Invalid data format' },
      { status: 400 }
    );
  }
}
