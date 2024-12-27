'use server';

import type { Session } from '@learnify/types/src/auth/types';
import { deleteSession, getSession, updateTokens } from '@/lib/session';
import { CLIENT_CONSTANTS } from '@/lib/constants/client';

let refreshPromise: Promise<Session | null> | null = null;

export async function getClientSession(): Promise<Session | null> {
  return await getSession();
}

export async function deleteClientSession(): Promise<void> {
  await deleteSession();
}

export async function refreshSession(): Promise<Session | null> {
  // Return existing refresh promise if one is in progress
  if (refreshPromise) {
    return await refreshPromise;
  }

  try {
    // Create new refresh promise
    refreshPromise = (async () => {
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

        const data = await response.json();
        
        if (!data.success || !data.data) {
          await deleteSession();
          return null;
        }

        const { accessToken, refreshToken } = data.data;

        // Update the session with new tokens
        await updateTokens({ accessToken, refreshToken });

        // Get and return the updated session
        return await getSession();
      } catch (error) {
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.error('Failed to refresh session:', error);
        await deleteSession();
        return null;
      }
    })();

    // Wait for the refresh operation to complete
    return await refreshPromise;
  } finally {
    // Clear the refresh promise after completion
    refreshPromise = null;
  }
}
