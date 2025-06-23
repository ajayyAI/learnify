'use client';

import { ScrollArea } from '@/components/ui/scroll-area';
import { AlertTriangle } from 'lucide-react';
import { InstructorCard } from './instructor-card';
import type { CurrentInstructorListProps } from './types';

export function CurrentInstructorList({
  instructorList,
  isRemoving,
  removeInstructor,
}: CurrentInstructorListProps) {
  if (instructorList.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-xl border-2 border-dashed bg-background/30 p-8 text-center backdrop-blur-sm">
        <AlertTriangle className="h-8 w-8 text-muted-foreground" />
        <div>
          <p className="font-medium text-foreground">
            No instructors assigned yet
          </p>
          <p className="text-muted-foreground text-sm">
            Use the search below to add instructors to this course
          </p>
        </div>
      </div>
    );
  }

  return (
    <ScrollArea className="max-h-[400px] space-y-4 pr-2">
      <div className="space-y-4">
        {instructorList.map((entry) => (
          <InstructorCard
            key={entry.instructorId}
            entry={entry}
            isRemoving={isRemoving}
            removeInstructor={removeInstructor}
          />
        ))}
      </div>
    </ScrollArea>
  );
}
