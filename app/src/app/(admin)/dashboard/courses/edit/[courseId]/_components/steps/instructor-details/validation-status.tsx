'use client';

import { AlertTriangle, CheckCircle, Info } from 'lucide-react';
import type { ValidationStatusProps } from './types';

// biome-ignore  lint/complexity/noExcessiveCognitiveComplexity: <explanation>
export function ValidationStatus({
  instructorCount,
  invalidCount,
}: ValidationStatusProps) {
  const hasInstructors = instructorCount > 0;
  const isValid = hasInstructors && invalidCount === 0;
  const noInstructors = !hasInstructors;
  const validInstructors = hasInstructors ? instructorCount - invalidCount : 0;

  return (
    <div className="mb-6 flex items-center justify-between rounded-xl border-2 bg-background/30 p-4 backdrop-blur-sm">
      <div className="flex items-center gap-3">
        <div className="flex h-6 w-6 items-center justify-center">
          {noInstructors ? (
            <Info className="h-5 w-5 text-amber-500" />
          ) : isValid ? (
            <CheckCircle className="h-5 w-5 text-green-500" />
          ) : (
            <AlertTriangle className="h-5 w-5 text-amber-500" />
          )}
        </div>
        <div>
          <p className="font-medium text-foreground text-sm">
            {noInstructors
              ? 'Add instructors to get started'
              : isValid
                ? 'All instructors configured'
                : 'Some instructors need profile completion'}
          </p>
          <p className="text-muted-foreground text-xs">
            {noInstructors
              ? 'At least one instructor is required to publish this course.'
              : isValid
                ? 'Ready to publish with complete instructor profiles.'
                : `${invalidCount} instructor${invalidCount > 1 ? 's' : ''} missing required profile information.`}
          </p>
        </div>
      </div>
      <div className="text-right">
        <p className="font-medium text-foreground text-sm">
          {instructorCount} Total
        </p>
        {hasInstructors && (
          <p className="text-muted-foreground text-xs">
            {validInstructors} {isValid ? 'Valid' : 'Complete'}
          </p>
        )}
      </div>
    </div>
  );
}
