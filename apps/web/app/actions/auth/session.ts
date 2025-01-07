'use server';

import 'server-only';

import {
  type ClientSession,
  type Session,
  UserRole,
} from '@learnify/types/src/auth/types';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { z } from 'zod';

import { CLIENT_CONSTANTS } from '@/lib/constants/client';
import { SESSION_SECRET_KEY } from '@/lib/constants/server';
import {
  AuthenticationError,
  SessionError,
  TokenVerificationError,
} from '@/lib/http/errors';

// Session configuration
const CONFIG = {
  SESSION_EXPIRY: 30 * 24 * 60 * 60 * 1000, // 30 days in milliseconds
  TOKEN_EXPIRY: '20d',
  COOKIE_NAME: 'session',
} as const;

// Zod schema for session validation
const sessionSchema = z.object({
  user: z.object({
    id: z.string(),
    email: z.string().email(),
    name: z.string(),
    role: z.nativeEnum(UserRole),
    image: z.string().nullable(),
  }),
  accessToken: z.string(),
  refreshToken: z.string(),
});

const encodedKey = new TextEncoder().encode(SESSION_SECRET_KEY);

export async function createSession(payload: Session): Promise<void> {
  try {
    // Validate payload
    sessionSchema.parse(payload);

    const expiredAt = new Date(Date.now() + CONFIG.SESSION_EXPIRY);

    const session = await new SignJWT(payload)
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime(CONFIG.TOKEN_EXPIRY)
      .sign(encodedKey);

    const cookieStore = cookies();
    (await cookieStore).set(CONFIG.COOKIE_NAME, session, {
      maxAge: CONFIG.SESSION_EXPIRY / 1000,
      path: '/',
      secure: true,
      httpOnly: true,
      sameSite: 'lax',
      expires: expiredAt,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new SessionError('Invalid session payload format');
    }
    throw new SessionError('Failed to create session');
  }
}

export async function getClientSession(): Promise<ClientSession | null> {
  try {
    const session = await getSession();
    if (!session) return null;

    return {
      user: session.user,
      accessToken: session.accessToken,
    };
  } catch (error) {
    console.error('[getClientSession] Error:', error);
    return null;
  }
}

export async function getSession(): Promise<Session | null> {
  try {
    const cookieStore = cookies();
    const cookie = (await cookieStore).get(CONFIG.COOKIE_NAME)?.value;
    if (!cookie) {
      return null;
    }

    const { payload } = await jwtVerify(cookie, encodedKey, {
      algorithms: ['HS256'],
    });
    // Validate session structure
    const session = sessionSchema.parse(payload);
    return session;
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('[getSession] Invalid session format:', error.errors);
      await clearSessionCookie();
      return null;
    }
    console.error('[getSession] Failed to verify session:', error);
    return null;
  }
}

export async function deleteSession(): Promise<void> {
  try {
    // Get current session first
    const session = await getSession();

    // Only attempt logout if we have a valid session
    if (session?.refreshToken) {
      try {
        await fetch(`${CLIENT_CONSTANTS.BACKEND_URL}/api/v1/auth/logout`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${session.refreshToken}`,
          },
        });
      } catch (error) {
        console.error('[deleteSession] API logout failed:', error);
      }
    }

    // Clear the cookie last
    const cookieStore = cookies();
    (await cookieStore).set(CONFIG.COOKIE_NAME, '', {
      maxAge: 0,
      path: '/',
      secure: true,
      httpOnly: true,
      sameSite: 'lax',
    });
  } catch (error) {
    console.error('[deleteSession] Error:', error);
  }
}

export async function updateTokens({
  accessToken,
  refreshToken,
}: {
  accessToken: string;
  refreshToken: string;
}): Promise<void> {
  try {
    const cookieStore = cookies();
    const cookie = (await cookieStore).get(CONFIG.COOKIE_NAME)?.value;
    if (!cookie) {
      throw new AuthenticationError('No session found');
    }

    const { payload } = await jwtVerify<Session>(cookie, encodedKey);
    if (!payload) {
      throw new AuthenticationError('Invalid session');
    }

    const newPayload: Session = {
      user: {
        ...payload.user,
      },
      accessToken,
      refreshToken,
    };

    // Validate new payload
    sessionSchema.parse(newPayload);
    await createSession(newPayload);
  } catch (error) {
    if (error instanceof AuthenticationError) {
      throw error;
    }
    if (error instanceof z.ZodError) {
      throw new SessionError('Invalid token format');
    }
    throw new TokenVerificationError('Failed to update tokens');
  }
}

export async function clearSessionCookie(): Promise<void> {
  try {
    const cookieStore = cookies();
    (await cookieStore).set(CONFIG.COOKIE_NAME, '', {
      maxAge: 0,
      path: '/',
      secure: true,
      httpOnly: true,
      sameSite: 'lax',
    });
  } catch (error) {
    console.error('[clearSessionCookie] Error:', error);
    throw new SessionError('Failed to clear session cookie');
  }
}
