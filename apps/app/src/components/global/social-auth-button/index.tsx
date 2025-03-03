'use client';

import type { SocialProvider } from '@/constants/forms';
import { useAuthSocial } from '@/hooks/authentication';
import { Button } from '@learnify/design-system/components/ui/button';
import type { ReactNode } from 'react';
import { Loader } from '../loader';

interface SocialAuthButtonProps {
  provider: SocialProvider;
  children: ReactNode;
  className?: string;
}

export const SocialAuthButton = ({
  provider,
  children,
  className = '',
}: SocialAuthButtonProps) => {
  const { loading, handleSocialSignIn } = useAuthSocial(provider);

  return (
    <Button
      className={`flex w-full gap-3 rounded-2xl border-themeGray ${className}`}
      variant="outline"
      onClick={handleSocialSignIn}
      disabled={loading}
    >
      <Loader loading={loading}>{children}</Loader>
    </Button>
  );
};
