'use client';

import { Button } from '@/components/ui/button';
import { BookOpen, Search } from 'lucide-react';
import Link from 'next/link';

export const EmptyEnrollmentsState = () => {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
        <BookOpen className="h-8 w-8 text-muted-foreground" />
      </div>

      <h2 className="mb-2 font-semibold text-xl">No courses yet</h2>
      <p className="mb-6 max-w-sm text-muted-foreground text-sm">
        You haven&apos;t enrolled in any courses yet. Browse our catalog to find
        courses that match your interests and career goals.
      </p>

      <Button asChild className="gap-2">
        <Link href="/courses">
          <Search className="h-4 w-4" />
          Browse Courses
        </Link>
      </Button>
    </div>
  );
};
