'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Users } from 'lucide-react';
import { InstructorCard } from './instructor-card';
import type { CourseInstructor } from './types';

interface InstructorListProps {
  instructors: CourseInstructor[];
  onRemoveInstructor: (index: number) => void;
  onUpdateInstructor: (
    index: number,
    updates: Partial<CourseInstructor>
  ) => void;
}

export function InstructorList({
  instructors,
  onRemoveInstructor,
  onUpdateInstructor,
}: InstructorListProps) {
  if (instructors.length === 0) {
    return (
      <Card className="border-2 border-muted-foreground/25 border-dashed">
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <div className="mb-4 rounded-full bg-muted p-4">
            <Users className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="mb-2 font-semibold text-lg">
            No instructors added yet
          </h3>
          <p className="max-w-sm text-muted-foreground text-sm leading-relaxed">
            Add instructors to your course using the search above. You need at
            least one instructor to publish your course.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {instructors.map((instructor, index) => (
        <InstructorCard
          key={`${instructor.instructorId}-${index}`}
          instructor={instructor}
          index={index}
          onRemove={() => onRemoveInstructor(index)}
          onUpdate={(updates) => onUpdateInstructor(index, updates)}
        />
      ))}
    </div>
  );
}
