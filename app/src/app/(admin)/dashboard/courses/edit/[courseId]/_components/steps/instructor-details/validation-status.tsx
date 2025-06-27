'use client';

import { Badge } from '@/components/ui/badge';
import { AlertCircle, CheckCircle, Info } from 'lucide-react';
import type { ValidationStatusProps } from './types';

export function ValidationStatus({
  instructorCount,
  invalidCount,
}: ValidationStatusProps) {
  const hasInstructors = instructorCount > 0;
  const isValid = hasInstructors && invalidCount === 0;

  if (isValid) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-green-200 bg-green-50/50 p-3 dark:border-green-800 dark:bg-green-950/30">
        <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
        <div className="flex-1">
          <p className="font-medium text-green-800 text-sm dark:text-green-300">
            All instructors configured
          </p>
          <p className="text-green-600 text-xs dark:text-green-400">
            Ready to publish with complete instructor profiles.
          </p>
        </div>
        <Badge
          variant="default"
          className="border-green-200 bg-green-100 text-green-800 dark:border-green-800 dark:bg-green-950 dark:text-green-400"
        >
          {instructorCount} Instructor{instructorCount !== 1 ? 's' : ''}
        </Badge>
      </div>
    );
  }

  if (!hasInstructors) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/50 p-3 dark:border-slate-700 dark:bg-slate-800/30">
        <Info className="h-4 w-4 text-slate-600 dark:text-slate-400" />
        <div className="flex-1">
          <p className="font-medium text-slate-800 text-sm dark:text-slate-300">
            Add instructors to get started
          </p>
          <p className="text-slate-600 text-xs dark:text-slate-400">
            At least one instructor is required to publish this course.
          </p>
        </div>
        <Badge
          variant="secondary"
          className="border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
        >
          0 Instructors
        </Badge>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 rounded-lg border border-slate-300 bg-slate-100/50 p-3 dark:border-slate-600 dark:bg-slate-700/30">
      <AlertCircle className="h-4 w-4 text-slate-700 dark:text-slate-300" />
      <div className="flex-1">
        <p className="font-medium text-slate-800 text-sm dark:text-slate-200">
          Some instructors need profile completion
        </p>
        <p className="text-slate-600 text-xs dark:text-slate-400">
          {invalidCount} instructor{invalidCount > 1 ? 's' : ''} missing
          required profile information.
        </p>
      </div>
      <Badge
        variant="secondary"
        className="border-slate-300 bg-slate-200 text-slate-700 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300"
      >
        {instructorCount} Instructor{instructorCount !== 1 ? 's' : ''}
      </Badge>
    </div>
  );
}
