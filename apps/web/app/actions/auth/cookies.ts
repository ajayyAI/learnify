import { SESSION_CONFIG } from '@/lib/config/session';
import { cookies } from 'next/headers';

export async function clearSessionCookie() {
  'use server';
  
  // Using cookies() directly without await
  const cookieStore = cookies();
  (await cookieStore).delete(SESSION_CONFIG.COOKIE_OPTIONS.name);
}

export async function setSessionCookie(value: string) {
  'use server';
  
  const cookieStore = cookies();
  (await cookieStore).set(SESSION_CONFIG.COOKIE_OPTIONS.name, value, SESSION_CONFIG.COOKIE_OPTIONS);
}
