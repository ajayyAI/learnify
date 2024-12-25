'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { Icons } from '../icons';

interface GoogleAuthButtonProps {
  isLoading?: boolean;
  onSubmit: () => Promise<void>;
}

export function GoogleAuthButton({
  isLoading,
  onSubmit,
}: GoogleAuthButtonProps) {
  return (
    <Button
      variant="outline"
      type="button"
      disabled={isLoading}
      onClick={onSubmit}
      className="w-full"
    >
      {isLoading ? (
        <Icons.spinner className="mr-2 h-4 w-4 animate-spin" />
      ) : (
        <Icons.google className="mr-2 h-4 w-4" />
      )}
      Continue with Google
    </Button>
  );
}
