'use client';

import { Button } from '@/components/ui/button';
import type { SocialProvider } from '@/constants/forms';
import { useAuthSocial } from '@/hooks/authentication';
import type { ReactNode } from 'react';
import { Loader } from '../loader';

interface SocialAuthButtonProps {
  provider: SocialProvider;
  children: ReactNode;
  className?: string;
  callbackURL?: string;
}

export const SocialAuthButton = ({
  provider,
  children,
  className = '',
  callbackURL,
}: SocialAuthButtonProps) => {
  const { loading, handleSocialSignIn } = useAuthSocial(provider, {
    callbackURL,
  });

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
