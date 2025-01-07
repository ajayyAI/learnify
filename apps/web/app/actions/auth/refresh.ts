'use server';

import {
  deleteSession,
  getSession,
  updateTokens,
} from '@/app/actions/auth/session';
import { CLIENT_CONSTANTS } from '@/lib/constants/client';
import type { ApiResponse } from '@learnify/types/src';
import type {
  ClientSession,
  RefreshResponseData,
} from '@learnify/types/src/auth/types';

export async function refreshSession(): Promise<ClientSession | null> {
  try {
    const currentSession = await getSession();
    if (!currentSession?.refreshToken) {
      await deleteSession();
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
      await deleteSession();
      return null;
    }

    const data: ApiResponse<RefreshResponseData> = await response.json();

    if (!data.success || !data.data) {
      await deleteSession();
      return null;
    }

    const { accessToken, refreshToken } = data.data.tokens;

    try {
      // Update the session with new tokens
      await updateTokens({ accessToken, refreshToken });

      // Return the sanitized session
      return {
        user: currentSession.user,
        accessToken,
      };
    } catch (error) {
      console.error('[refreshSession] Failed to update tokens:', error);
      await deleteSession();
      return null;
    }
  } catch (error) {
    console.error('[refreshSession] Failed to refresh session:', error);
    await deleteSession();
    return null;
  }
}
