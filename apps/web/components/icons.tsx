import { Check, Eye, EyeOff, Loader2, X, type LucideIcon } from 'lucide-react';
import type * as React from 'react';

export type Icon = LucideIcon;

export const Icons = {
  eye: Eye,
  eyeOff: EyeOff,
  spinner: Loader2,
  check: Check,
  x: X,
  google: ({ ...props }: React.ComponentProps<'svg'>) => (
    <svg
      aria-hidden="true"
      focusable="false"
      role="img"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      {...props}
    >
      <path
        fill="#4285F4"
        d="M24 9.5c3.1 0 5.2 1.3 6.4 2.4l4.7-4.7C32.4 4.7 28.7 3 24 3 14.7 3 7.2 8.7 4.3 16.5l5.5 4.3C11.5 14.5 17.2 9.5 24 9.5z"
      />
      <path
        fill="#EA4335"
        d="M46.5 24c0-1.6-.1-2.8-.4-4.1H24v8.1h12.7c-.5 2.5-1.9 4.6-3.9 6.1l5.5 4.3C42.7 35.5 46.5 30.2 46.5 24z"
      />
      <path
        fill="#FBBC05"
        d="M10.3 28.5c-1-2.5-1-5.2 0-7.7l-5.5-4.3C2.1 19.5 1 21.7 1 24s1.1 4.5 3.8 7.5l5.5-4.3z"
      />
      <path
        fill="#34A853"
        d="M24 46.5c6.5 0 12-2.1 16-5.8l-5.5-4.3c-2.4 1.6-5.4 2.6-8.5 2.6-6.8 0-12.5-4.9-14.5-11.5l-5.5 4.3C7.2 39.3 14.7 46.5 24 46.5z"
      />
      <path fill="none" d="M0 0h48v48H0z" />
    </svg>
  ),
} as const;
