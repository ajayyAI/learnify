export const SESSION_CONFIG = {
  DURATION: {
    DEFAULT: 20 * 24 * 60 * 60 * 1000, // 20 days
    EXTENDED: 30 * 24 * 60 * 60 * 1000, // 30 days
  },
  COOKIE_OPTIONS: {
    name: 'session',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
  },
} as const;
