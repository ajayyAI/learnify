'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { ExternalLink, Mail, MoreVertical } from 'lucide-react';
import { REQUIRED_FIELDS, ROLE_CONFIG, STATUS_CONFIG } from './constants';
import type { InstructorCardProps } from './types';

export function InstructorCard({
  instructor,
  onRemove,
  onUpdate,
  isRemovalBlocked = false,
  blockReason,
}: InstructorCardProps) {
  const roleConfig = ROLE_CONFIG[instructor.role];
  const statusConfig = STATUS_CONFIG[instructor.status];

  const missingFields = REQUIRED_FIELDS.filter((field) => {
    if (field === 'image') return !instructor.instructor.image;
    return !instructor.instructor[field];
  });

  const isComplete = missingFields.length === 0;

  return (
    <Card className="group transition-shadow hover:shadow-sm">
      <CardContent className="p-6">
        <div className="flex items-start gap-4">
          {/* Avatar */}
          <div className="relative flex-shrink-0">
            <Avatar className="h-12 w-12 ring-1 ring-border">
              <AvatarImage
                src={instructor.instructor.image || ''}
                alt={instructor.instructor.name}
              />
              <AvatarFallback className="bg-muted">
                {instructor.instructor.name[0]?.toUpperCase()}
              </AvatarFallback>
            </Avatar>
            {instructor.isFeatured && (
              <div className="-top-1 -right-1 absolute rounded-full border bg-background p-0.5">
                <span className="text-xs">⭐</span>
              </div>
            )}
          </div>

          {/* Content */}
          <div className="min-w-0 flex-1">
            <div className="mb-3 flex items-start justify-between">
              <div className="min-w-0 flex-1">
                <h4 className="truncate font-semibold text-base">
                  {instructor.instructor.name}
                </h4>
                <div className="mt-1 flex items-center gap-1">
                  <Mail className="h-3 w-3 text-muted-foreground" />
                  <span className="truncate text-muted-foreground text-sm">
                    {instructor.instructor.email}
                  </span>
                </div>
              </div>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem
                    onClick={() =>
                      onUpdate({ isFeatured: !instructor.isFeatured })
                    }
                  >
                    <span className="mr-2">⭐</span>
                    {instructor.isFeatured
                      ? 'Remove Featured'
                      : 'Mark as Featured'}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled
                    onClick={() => onUpdate({ canEdit: !instructor.canEdit })}
                  >
                    <span className="mr-2">✎</span>
                    {instructor.canEdit
                      ? 'Remove Edit Access'
                      : 'Grant Edit Access'}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled
                    onClick={() =>
                      onUpdate({ canManageQA: !instructor.canManageQA })
                    }
                  >
                    <span className="mr-2">⚡</span>
                    {instructor.canManageQA
                      ? 'Remove QA Access'
                      : 'Grant QA Access'}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div>
                        <DropdownMenuItem
                          onClick={isRemovalBlocked ? undefined : onRemove}
                          disabled={isRemovalBlocked}
                          className={
                            isRemovalBlocked
                              ? 'text-muted-foreground'
                              : 'text-destructive'
                          }
                        >
                          <span className="mr-2">🗑️</span>
                          Remove Instructor
                        </DropdownMenuItem>
                      </div>
                    </TooltipTrigger>
                    {isRemovalBlocked && blockReason && (
                      <TooltipContent>
                        <p className="max-w-xs text-sm">{blockReason}</p>
                      </TooltipContent>
                    )}
                  </Tooltip>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* Badges */}
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Badge variant={roleConfig.badge} className="text-xs">
                <span className="mr-1">{roleConfig.emoji}</span>
                {roleConfig.label}
              </Badge>
              <Badge variant={statusConfig.badge} className="text-xs">
                {statusConfig.label}
              </Badge>
              {instructor.canEdit && (
                <Badge variant="outline" className="text-xs">
                  <span className="mr-1">✎</span>
                  Editor
                </Badge>
              )}
              {instructor.canManageQA && (
                <Badge variant="outline" className="text-xs">
                  <span className="mr-1">⚡</span>
                  QA Manager
                </Badge>
              )}
            </div>

            {/* Details */}
            {instructor.instructor.headline && (
              <p className="mb-2 line-clamp-2 text-muted-foreground text-sm">
                {instructor.instructor.headline}
              </p>
            )}

            {instructor.instructor.website && (
              <div className="mb-3 flex items-center gap-1 text-muted-foreground text-xs">
                <ExternalLink className="h-3 w-3" />
                <a
                  href={instructor.instructor.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="truncate hover:text-foreground"
                >
                  {instructor.instructor.website}
                </a>
              </div>
            )}

            {/* Profile completion warning */}
            {!isComplete && (
              <div className="flex items-start gap-2 rounded-lg border bg-muted/50 p-3">
                <span className="mt-0.5 text-sm">⚠️</span>
                <div>
                  <p className="font-medium text-sm">Profile incomplete</p>
                  <p className="mt-1 text-muted-foreground text-xs">
                    Missing: {missingFields.join(', ')}
                  </p>
                </div>
              </div>
            )}

            {/* Removal protection notice */}
            {isRemovalBlocked && (
              <div className="flex items-start gap-2 rounded-lg border bg-muted/50 p-3">
                <span className="mt-0.5 text-sm">🛡️</span>
                <div>
                  <p className="font-medium text-sm">Protected instructor</p>
                  <p className="mt-1 text-muted-foreground text-xs">
                    {blockReason}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
