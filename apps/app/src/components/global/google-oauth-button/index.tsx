'use client';

import { Google } from '@/icons';
import { SocialAuthButton } from '../social-auth-button';

export const GoogleAuthButton = () => {
  return (
    <SocialAuthButton
      provider="google"
      className="bg-white text-black hover:bg-white/90 hover:text-black"
    >
      <Google />
      Sign In with Google
    </SocialAuthButton>
  );
};
