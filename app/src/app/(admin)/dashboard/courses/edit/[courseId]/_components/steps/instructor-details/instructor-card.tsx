'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  AlertTriangle,
  CheckCircle,
  Loader2,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { InstructorCardProps } from './types';

export function InstructorCard({
  entry,
  isRemoving,
  removeInstructor,
}: InstructorCardProps) {
  const id = entry.instructorId;
  const { name = '', image, headline = '', bio = '' } = entry.instructor;
  const { status, acceptedAt } = entry;

  const missingFields: string[] = [];
  if (!headline) missingFields.push('headline');
  if (!bio) missingFields.push('bio');
  if (!image) missingFields.push('image');

  return (
    <div className="flex items-center justify-between rounded-xl border-2 bg-background/50 p-4 backdrop-blur-sm transition-all duration-200 hover:bg-background/70">
      <div className="flex items-center gap-3 truncate">
        {missingFields.length > 0 ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex h-5 w-5 items-center justify-center">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
              </div>
            </TooltipTrigger>
            <TooltipContent>
              Missing {missingFields.join(' and ')}
            </TooltipContent>
          </Tooltip>
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex h-5 w-5 items-center justify-center">
                <CheckCircle className="h-4 w-4 text-green-500" />
              </div>
            </TooltipTrigger>
            <TooltipContent>All details present</TooltipContent>
          </Tooltip>
        )}

        <Avatar className="h-12 w-12">
          {image && <AvatarImage src={image} alt={name} />}
          <AvatarFallback className="bg-primary/10 backdrop-blur-sm">
            {name
              .split(' ')
              .map((p) => p[0])
              .slice(0, 2)
              .join('')
              .toUpperCase()}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate font-medium text-foreground">{name}</p>
            {status === 'ACCEPTED' && (
              <Badge
                variant="outline"
                className="flex items-center gap-1 border-green-200 bg-green-50 px-2 py-1 text-green-700 dark:border-green-800 dark:bg-green-950/30 dark:text-green-400"
              >
                <CheckCircle className="h-3 w-3" />
                <span className="text-xs">Accepted</span>
              </Badge>
            )}
            {status === 'INVITED' && (
              <Badge
                variant="outline"
                className="flex items-center gap-1 border-blue-200 bg-blue-50 px-2 py-1 text-blue-700 dark:border-blue-800 dark:bg-blue-950/30 dark:text-blue-400"
              >
                <Loader2 className="h-3 w-3 animate-spin" />
                <span className="text-xs">Invited</span>
              </Badge>
            )}
            {status === 'DECLINED' && (
              <Badge
                variant="outline"
                className="flex items-center gap-1 border-red-200 bg-red-50 px-2 py-1 text-red-700 dark:border-red-800 dark:bg-red-950/30 dark:text-red-400"
              >
                <XCircle className="h-3 w-3" />
                <span className="text-xs">Declined</span>
              </Badge>
            )}
            {status === 'REMOVED' && (
              <Badge
                variant="outline"
                className="flex items-center gap-1 border-slate-200 bg-slate-50 px-2 py-1 text-slate-700 dark:border-slate-800 dark:bg-slate-950/30 dark:text-slate-400"
              >
                <Trash2 className="h-3 w-3" />
                <span className="text-xs">Removed</span>
              </Badge>
            )}
          </div>
          {headline && (
            <p className="truncate text-muted-foreground text-sm">{headline}</p>
          )}
          {status === 'ACCEPTED' && acceptedAt && (
            <p className="text-muted-foreground text-xs">
              Accepted {new Date(acceptedAt).toLocaleDateString()}
            </p>
          )}
        </div>
      </div>

      <Button
        variant="ghost"
        size="icon"
        className="rounded-xl text-destructive hover:bg-destructive/10"
        aria-label="Remove instructor"
        disabled={isRemoving}
        onClick={() => removeInstructor(id)}
      >
        {isRemoving ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Trash2 className="h-4 w-4" />
        )}
      </Button>
    </div>
  );
}
