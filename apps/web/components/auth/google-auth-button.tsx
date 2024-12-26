'use client';

import { CLIENT_CONSTANTS } from '@/lib/constants/client';
import { Button } from '@learnify/design-system/components/ui/button';
import { Icons } from '../icons';

export function GoogleAuthButton() {
  return (
    <Button variant="outline" asChild className="w-full">
      <a
        href={`${CLIENT_CONSTANTS.BACKEND_URL}/api/v1/auth/google`}
        className="flex items-center justify-center gap-2"
      >
        <Icons.google className="h-4 w-4" />
        Continue with Google
      </a>
    </Button>
  );
}
