'use client';

import { Google } from '@/icons';
import { Button } from '@learnify/design-system/components/ui/button';
import { Loader } from '../loader';

export const GoogleAuthButton = () => {
  return (
    <Button
      className="flex w-full gap-3 rounded-2xl border-themeGray bg-themeBlack"
      variant="outline"
    >
      <Loader loading={false}>
        <Google />
        Google
      </Loader>
    </Button>
  );
};
