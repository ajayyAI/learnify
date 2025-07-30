'use client';

import { Google } from '@/icons';
import { SocialAuthButton } from '../social-auth-button';

interface GoogleAuthButtonProps {
  callbackURL?: string;
}

export const GoogleAuthButton = ({
  callbackURL,
}: GoogleAuthButtonProps = {}) => {
  return (
    <SocialAuthButton
      provider="google"
      className="bg-white text-black hover:bg-white/90 hover:text-black"
      callbackURL={callbackURL}
    >
      <Google />
      Sign In with Google
    </SocialAuthButton>
  );
};
