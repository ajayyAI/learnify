'use client';

import { useCourseBySlug } from '@/hooks/course';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@learnify/design-system/components/ui/card';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { Check } from 'lucide-react';
import type { FC } from 'react';

interface WhatYoullLearnCardProps {
  slug: string;
}

export const WhatYoullLearnCard: FC<WhatYoullLearnCardProps> = ({ slug }) => {
  const { data: course, isLoading } = useCourseBySlug({
    slug,
    options: { includeRelations: false },
  });

  if (isLoading || !course) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48 rounded-md" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {new Array(4).fill(0).map((_, i) => (
            <Skeleton key={i} className="h-8 w-full rounded-md" />
          ))}
        </div>
      </div>
    );
  }

  const learningPoints = course.learningObjectives || [];

  return (
    <Card className="rounded-xl border bg-card shadow">
      <CardHeader>
        <CardTitle className="font-bold text-2xl">What you'll learn</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {learningPoints.map((point, index) => (
            <li key={index} className="flex items-start gap-3">
              <Check className="mt-1 h-5 w-5 flex-shrink-0 text-foreground/70" />
              <span className="text-foreground/70 text-sm">{point}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
};
