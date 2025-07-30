import { Button } from '@/components/ui/button';
import { Award, Search } from 'lucide-react';
import Link from 'next/link';

export function EmptyCertificates() {
  return (
    <div className="flex flex-col items-center justify-center space-y-6 py-20 text-center">
      <div className="flex h-24 w-24 items-center justify-center rounded-full bg-primary/10">
        <Award className="h-12 w-12 text-primary" />
      </div>

      <div className="space-y-2">
        <h2 className="font-semibold text-3xl">No certificates yet</h2>
        <p className="mx-auto max-w-md text-muted-foreground text-sm">
          You haven&apos;t earned any certificates yet. Complete courses to earn
          certificates that showcase your skills and achievements.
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
}
