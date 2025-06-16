import { SERVER } from '@/lib/env/server';
import { type NextRequest, NextResponse } from 'next/server';

interface TurnstileVerifyResponse {
  success: boolean;
  'error-codes'?: string[];
  challenge_ts?: string;
  hostname?: string;
  action?: string;
  cdata?: string;
}

/**
 * Validates a Cloudflare Turnstile token
 * @param token The token to validate
 * @returns Whether the token is valid
 */
async function validateTurnstileToken(token: string): Promise<boolean> {
  try {
    const formData = new FormData();
    formData.append('secret', SERVER.TURNSTILE_SECRET_KEY || '');
    formData.append('response', token);

    const response = await fetch(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        body: formData,
      }
    );

    const data = (await response.json()) as TurnstileVerifyResponse;
    return data.success;
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: <explanation>
    console.error('Error validating Turnstile token:', error);
    return false;
  }
}

/**
 * API route handler for validating Turnstile tokens
 */
export async function POST(request: NextRequest) {
  try {
    const { token } = await request.json();

    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Token is required' },
        { status: 400 }
      );
    }

    const isValid = await validateTurnstileToken(token);

    if (!isValid) {
      return NextResponse.json(
        { success: false, error: 'Invalid token' },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: <explanation>
    console.error('Error in Turnstile validation route:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
