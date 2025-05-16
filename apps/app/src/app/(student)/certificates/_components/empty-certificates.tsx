import { Button } from '@learnify/design-system/components/ui/button';
import { Award, BookOpenIcon } from 'lucide-react';
import Link from 'next/link';

export function EmptyCertificates() {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-card p-8 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
        <Award className="h-8 w-8 text-primary" />
      </div>
      <h2 className="mb-2 font-semibold text-xl">No Certificates Yet</h2>
      <p className="mb-6 max-w-md text-muted-foreground">
        Complete courses to earn certificates that showcase your skills and
        achievements. Certificates can be downloaded, shared, and added to your
        professional profiles.
      </p>
      <Link href="/courses">
        <Button className="flex items-center gap-2">
          <BookOpenIcon className="h-4 w-4" />
          <span>Explore Courses</span>
        </Button>
      </Link>
    </div>
  );
}
