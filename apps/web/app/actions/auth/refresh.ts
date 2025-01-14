'use server';
import 'server-only';

import { SESSION_CONFIG } from '@/lib/config/session';
import { CLIENT_CONSTANTS } from '@/lib/constants/client';
import type { ApiResponse } from '@learnify/types/src';
import type {
  ClientSession,
  RefreshResponseData,
} from '@learnify/types/src/auth/types';
import { cookies } from 'next/headers';
import { clearSessionCookie } from './cookies';
import { updateSessionTokens, verifySessionToken } from './session';

export async function refreshSession(): Promise<ClientSession | null> {
  try {
    const token = (await cookies()).get(
      SESSION_CONFIG.COOKIE_OPTIONS.name
    )?.value;
    const currentSession = await verifySessionToken(token);

    if (!currentSession?.refreshToken) {
      await clearSessionCookie();
      return null;
    }

    const response = await fetch(
      `${CLIENT_CONSTANTS.BACKEND_URL}/api/v1/auth/refresh`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${currentSession.refreshToken}`,
        },
      }
    );

    if (!response.ok) {
      await clearSessionCookie();
      return null;
    }

    const data = (await response.json()) as ApiResponse<RefreshResponseData>;

    if (!data.success || !data.data) {
      await clearSessionCookie();
      return null;
    }

    const { accessToken, refreshToken } = data.data.tokens;

    try {
      await updateSessionTokens({ accessToken, refreshToken });
      return {
        user: currentSession.user,
        accessToken,
      };
    } catch (error) {
      console.error('[refreshSession] Failed to update tokens:', error);
      await clearSessionCookie();
      return null;
    }
  } catch (error) {
    console.error('[refreshSession] Error:', error);
    await clearSessionCookie();
    return null;
  }
}
