'use server';

import 'server-only';

import type { ClientSession, Session } from '@learnify/types/src/auth/types';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

import { CLIENT_CONSTANTS } from '@/lib/constants/client';
import { SESSION_SECRET_KEY } from '@/lib/constants/server';

const encodedKey = new TextEncoder().encode(SESSION_SECRET_KEY);

// Session cookie will expire in 30 days
const SESSION_EXPIRY = 30 * 24 * 60 * 60 * 1000; // 30 days in milliseconds

const TOKEN_EXPIRY = '20d';

export async function createSession(payload: Session) {
  const expiredAt = new Date(Date.now() + SESSION_EXPIRY);

  const session = await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(TOKEN_EXPIRY)
    .sign(encodedKey);

  (await cookies()).set('session', session, {
    httpOnly: true,
    secure: true,
    expires: expiredAt,
    sameSite: 'lax',
    path: '/',
  });
}


export async function getClientSession(): Promise<ClientSession | null> {
  const session = await getSession();
  if (!session) return null;

  return {
    user: session.user,
    accessToken: session.accessToken,
  };
}

export async function getSession() {
  const cookie = (await cookies()).get('session')?.value;

  if (!cookie) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(cookie, encodedKey, {
      algorithms: ['HS256'],
    });

    return payload as Session;
  } catch (err) {
    // biome-ignore lint/suspicious/noConsole: <explanation>
    console.error('Failed to verify the session', err);
    return null;
  }
}

export async function deleteSession() {
  const session = await getSession();
  if (!session) {
    return;
  }
  (await cookies()).delete('session');

  // api call to logout
  await fetch(`${CLIENT_CONSTANTS.BACKEND_URL}/api/v1/auth/logout`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.refreshToken}`,
    },
  });
}

export async function updateTokens({
  accessToken,
  refreshToken,
}: {
  accessToken: string;
  refreshToken: string;
}) {
  const cookie = (await cookies()).get('session')?.value;
  if (!cookie) {
    return null;
  }

  const { payload } = await jwtVerify<Session>(cookie, encodedKey);

  if (!payload) {
    throw new Error('Session not found');
  }

  const newPayload: Session = {
    user: {
      ...payload.user,
    },
    accessToken,
    refreshToken,
  };

  await createSession(newPayload);
}

export async function clearSessionCookie() {
  (await cookies()).delete('session');
}