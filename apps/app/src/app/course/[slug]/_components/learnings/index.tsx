'use client';

import { useCourse } from '@/hooks/courses';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@learnify/design-system/components/ui/card';
import { Check } from 'lucide-react';
import type { FC } from 'react';

interface WhatYoullLearnCardProps {
  slug: string;
}

export const WhatYoullLearnCard: FC<WhatYoullLearnCardProps> = ({ slug }) => {
  const { data, isLoading } = useCourse(slug);
  const course = data?.course;

  if (isLoading || !course) return null;

  const learningPoints = course.learningGoals || [];

  return (
    <Card className="rounded-xl border bg-card shadow">
      <CardHeader>
        <CardTitle className="font-bold text-2xl">What you'll learn</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="grid grid-cols-1 gap-8 md:grid-cols-2">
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
