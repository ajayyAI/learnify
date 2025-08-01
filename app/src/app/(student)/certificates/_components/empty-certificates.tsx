import { Button } from '@/components/ui/button';
import { Award, Search } from 'lucide-react';
import Link from 'next/link';

export function EmptyCertificates() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
        <Award className="h-8 w-8 text-muted-foreground" />
      </div>

      <h2 className="mb-2 font-semibold text-xl">No certificates yet</h2>
      <p className="mb-6 max-w-sm text-muted-foreground text-sm">
        Complete courses to earn certificates that showcase your achievements.
      </p>

      <Button asChild className="gap-2">
        <Link href="/courses">
          <Search className="h-4 w-4" />
          Browse Courses
        </Link>
      </Button>
    </div>
  );
}
