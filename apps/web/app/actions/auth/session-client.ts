'use server';

import type { RefreshResponseData, Session, ClientSession } from '@learnify/types/src/auth/types';
import { deleteSession, getSession, updateTokens } from '@/lib/session';
import { CLIENT_CONSTANTS } from '@/lib/constants/client';
import type { ApiResponse } from '@learnify/types/src';

function sanitizeSession(session: Session | null): ClientSession | null {
  if (!session) return null;
  
  return {
    user: session.user,
    accessToken: session.accessToken,
  };
}

export async function getClientSession(): Promise<ClientSession | null> {
  const session = await getSession();
  return sanitizeSession(session);
}

export async function deleteClientSession(): Promise<void> {
  await deleteSession();
}

export async function refreshSession(): Promise<ClientSession | null> {
  try {
    const currentSession = await getSession();
    
    if (!currentSession?.refreshToken) {
      return null;
    }

    const response = await fetch(
      `${CLIENT_CONSTANTS.BACKEND_URL}/api/v1/auth/refresh`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${currentSession.refreshToken}`,
        },
      }
    );

    if (!response.ok) {
      // If refresh fails, clear the session
      await deleteSession();
      return null;
    }

    const data: ApiResponse<RefreshResponseData> = await response.json();
    
    if (!data.success || !data.data) {
      await deleteSession();
      return null;
    }
    const { accessToken, refreshToken } = data.data.tokens;

    // Update the session with new tokens
    await updateTokens({ accessToken, refreshToken });

    // Get and return the sanitized session
    const session = await getSession();
    return sanitizeSession(session);
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: <explanation>
    console.error('Failed to refresh session:', error);
    await deleteSession();
    return null;
  }
}
