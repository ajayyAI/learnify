'use server';

import {
  deleteSession,
  getClientSession,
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
    return getClientSession();
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: <explanation>
    console.error('Failed to refresh session:', error);
    await deleteSession();
    return null;
  }
}

