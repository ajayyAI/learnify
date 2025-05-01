'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { BookOpen, Search } from 'lucide-react';
import Link from 'next/link';

export const EmptyEnrollmentsState = () => {
  return (
    <div className="flex flex-col items-center justify-center space-y-6 py-20 text-center">
      <div className="flex h-24 w-24 items-center justify-center rounded-full bg-primary/10">
        <BookOpen className="h-12 w-12 text-primary" />
      </div>

      <div className="space-y-2">
        <h2 className="font-semibold text-3xl">No courses yet</h2>
        <p className="mx-auto max-w-md text-muted-foreground text-sm">
          You haven&apos;t enrolled in any courses yet. Browse our catalog to
          find courses that match your interests and career goals.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4">
        <Button asChild size="lg" className="gap-2">
          <Link href="/courses">
            <Search className="h-4 w-4" />
            Browse Courses
          </Link>
        </Button>
      </div>
    </div>
  );
};
