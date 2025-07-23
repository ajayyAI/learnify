'use client';

import { Button } from '@/components/ui/button';
import { LockIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { memo } from 'react';

export interface LockedContentProps {
  courseSlug: string;
}

/**
 * Locked content component for non-enrolled users
 */
export const LockedContent = memo(function LockedContent({
  courseSlug,
}: LockedContentProps) {
  const router = useRouter();

  return (
    <div className="relative flex aspect-video w-full flex-col items-center justify-center overflow-hidden rounded-lg border border-white/20 bg-black/80 p-4">
      <div className="flex max-w-xs flex-col items-center gap-2 text-center text-white sm:max-w-md sm:gap-4">
        <LockIcon
          aria-hidden="true"
          className="h-10 w-10 text-purple-400 sm:h-16 sm:w-16"
        />
        <h2 className="font-semibold text-lg sm:text-xl">Content Locked</h2>
        <p className="text-gray-300 text-sm sm:text-base">
          Enroll to access all course materials.
        </p>
        <Button
          onClick={() => router.push(`/course/${courseSlug}`)}
          size="sm"
          className="mt-1 sm:mt-2"
          variant="default"
        >
          Enroll Now
        </Button>
      </div>
    </div>
  );
});
