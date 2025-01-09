"use server";

import { SESSION_CONFIG } from '@/lib/config/session';
import { cookies } from 'next/headers';

export async function clearSessionCookie() {
  const cookieStore = cookies();
  (await cookieStore).delete(SESSION_CONFIG.COOKIE_OPTIONS.name);
}

export async function setSessionCookie(value: string) {
  const cookieStore = cookies();
  (await cookieStore).set(
    SESSION_CONFIG.COOKIE_OPTIONS.name,
    value,
    SESSION_CONFIG.COOKIE_OPTIONS
  );
}
