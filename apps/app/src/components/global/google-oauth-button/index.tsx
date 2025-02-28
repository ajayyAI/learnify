'use client';

import { Google } from '@/icons';
import { Button } from '@learnify/design-system/components/ui/button';
import { Loader } from '../loader';

export const GoogleAuthButton = () => {
  return (
    <Button
      className="flex w-full gap-3 rounded-2xl border-themeGray bg-white text-black hover:bg-white/90 hover:text-black"
      variant="outline"
    >
      <Loader loading={false}>
        <Google />
        Sign In with Google
      </Loader>
    </Button>
  );
};
