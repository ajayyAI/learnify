import { PUBLIC } from '@/lib/env/client';
import {
  inferAdditionalFields,
  magicLinkClient,
} from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

export const authClient = createAuthClient({
  baseURL: PUBLIC.BACKEND_URL,
  plugins: [
    magicLinkClient(),
    inferAdditionalFields({
      user: {
        role: {
          type: 'string',
        },
      },
    }),
  ],
  fetchOptions: {
    credentials: 'include',
  },
});

export const { signIn, signOut, signUp, useSession } = authClient;
