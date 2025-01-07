'use server';

import type { ClientSession, Session } from '@learnify/types/src/auth/types';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

import { SESSION_CONFIG } from '@/lib/config/session';
import { CLIENT_CONSTANTS } from '@/lib/constants/client';
import { SESSION_SECRET_KEY } from '@/lib/constants/server';
import {
  AuthenticationError,
  SessionError,
  TokenVerificationError,
} from '@/lib/http/errors';

const jwtKey = new TextEncoder().encode(SESSION_SECRET_KEY);

/**
 * Creates and signs a new session token
 * @param session - Session data containing user information and tokens
 */

// biome-ignore lint/suspicious/useAwait: <explanation>
async function createSessionToken(session: Session): Promise<string> {
  if (!SESSION_SECRET_KEY) {
    throw new SessionError('Session secret key is not configured');
  }

  return new SignJWT(session)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(jwtKey);
}

/**
 * Validates and decodes a session token
 * @param token - JWT session token
 */
export async function verifySessionToken(
  token?: string
): Promise<Session | null> {
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, jwtKey, {
      algorithms: ['HS256'],
    });
    return payload as Session;
  } catch (error) {
    console.error('Session verification failed:', error);
    return null;
  }
}

/**
 * Initializes a new authenticated session
 * @param sessionData - Session information including user details and tokens
 */
export async function initializeSession(sessionData: Session): Promise<void> {
  try {
    const expiresAt = new Date(Date.now() + SESSION_CONFIG.DURATION.DEFAULT);
    const sessionToken = await createSessionToken(sessionData);

    (await cookies()).set(SESSION_CONFIG.COOKIE_OPTIONS.name, sessionToken, {
      ...SESSION_CONFIG.COOKIE_OPTIONS,
      expires: expiresAt,
    });
  } catch (_error) {
    throw new SessionError('Failed to initialize session');
  }
}

/**
 * Retrieves and validates the current session
 * @returns Authenticated session data or null
 */
export async function getAuthenticatedSession(): Promise<ClientSession | null> {
  const sessionToken = (await cookies()).get(
    SESSION_CONFIG.COOKIE_OPTIONS.name
  )?.value;
  const session = await verifySessionToken(sessionToken);

  if (!session?.user?.id || !session.accessToken) {
    return null;
  }

  return {
    user: session.user,
    accessToken: session.accessToken,
  };
}

/**
 * Extends the current session duration
 * @returns Success status of session extension
 */
export async function extendSession(): Promise<boolean> {
  const sessionToken = (await cookies()).get(
    SESSION_CONFIG.COOKIE_OPTIONS.name
  )?.value;
  const session = await verifySessionToken(sessionToken);

  if (!sessionToken || !session) {
    return false;
  }

  const extendedExpiry = new Date(
    Date.now() + SESSION_CONFIG.DURATION.EXTENDED
  );
  (await cookies()).set(SESSION_CONFIG.COOKIE_OPTIONS.name, sessionToken, {
    ...SESSION_CONFIG.COOKIE_OPTIONS,
    expires: extendedExpiry,
  });

  return true;
}

/**
 * Updates session tokens after refresh
 * @param tokens - New access and refresh tokens
 */
export async function updateSessionTokens(tokens: {
  accessToken: string;
  refreshToken: string;
}): Promise<void> {
  try {
    const currentToken = (await cookies()).get(
      SESSION_CONFIG.COOKIE_OPTIONS.name
    )?.value;
    const currentSession = await verifySessionToken(currentToken);

    if (!currentSession) {
      throw new AuthenticationError('Invalid session');
    }

    const updatedSession: Session = {
      user: currentSession.user,
      ...tokens,
    };

    await initializeSession(updatedSession);
  } catch (error) {
    if (error instanceof AuthenticationError) throw error;
    throw new TokenVerificationError('Failed to update session tokens');
  }
}

/**
 * Terminates the current session and performs logout
 */
export async function terminateSession(): Promise<void> {
  try {
    const session = await verifySessionToken(
      (await cookies()).get(SESSION_CONFIG.COOKIE_OPTIONS.name)?.value
    );

    if (session?.refreshToken) {
      await fetch(`${CLIENT_CONSTANTS.BACKEND_URL}/api/v1/auth/logout`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.refreshToken}`,
        },
      });
    }
  } catch (error) {
    console.error('Logout failed:', error);
  } finally {
    (await cookies()).delete(SESSION_CONFIG.COOKIE_OPTIONS.name);
  }
}
