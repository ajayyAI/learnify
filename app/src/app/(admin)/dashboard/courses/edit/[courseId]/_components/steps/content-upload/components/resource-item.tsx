'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import type { LessonResource } from '@/hooks/course-form/schema';
import { cn } from '@/lib/utils';
import { CheckCircle, ExternalLink, File, Loader2, Trash2 } from 'lucide-react';

interface ResourceItemProps {
  resource: LessonResource;
  index: number;
  onRemove: (index: number) => void;
  onUpdate?: (index: number, updates: Partial<LessonResource>) => void;
}

export function ResourceItem({ resource, index, onRemove }: ResourceItemProps) {
  // Determine resource status - simplified
  const getResourceStatus = () => {
    if (resource.id) {
      return {
        type: 'saved',
        message: 'Saved',
        canRemove: true,
      };
    }

    return {
      type: 'pending',
      message: 'Will be saved when you save the course',
      canRemove: true,
    };
  };

  const status = getResourceStatus();

  // Get status badge
  const getStatusBadge = () => {
    switch (status.type) {
      case 'pending':
        return (
          <Badge variant="outline" className="text-xs">
            <Loader2 size={10} className="mr-1 animate-spin" />
            Pending
          </Badge>
        );
      case 'saved':
        return (
          <Badge variant="default" className="text-xs">
            <CheckCircle size={10} className="mr-1" />
            Saved
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-xs">
            Unknown
          </Badge>
        );
    }
  };

  // Get border color based on status
  const getBorderColor = () => {
    if (status.type === 'saved') return 'border-gray-200';
    return 'border';
  };

  return (
    <Card className={cn('transition-colors', getBorderColor())}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          {/* Resource Icon */}
          <div className="mt-1 flex-shrink-0">
            {resource.type === 'EXTERNAL' ? (
              <ExternalLink size={16} className="text-muted-foreground" />
            ) : (
              <File size={16} className="text-muted-foreground" />
            )}
          </div>

          {/* Resource Details */}
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-sm">{resource.title}</p>

                {/* Resource URL/Info */}
                {resource.type === 'EXTERNAL' && resource.externalUrl && (
                  <p className="mt-1 truncate text-muted-foreground text-xs">
                    {resource.externalUrl}
                  </p>
                )}

                {resource.type === 'INTERNAL' && resource.asset && (
                  <p className="mt-1 truncate text-muted-foreground text-xs">
                    {resource.asset.fileName}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                {getStatusBadge()}

                {/* Action Buttons */}
                {status.canRemove && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onRemove(index)}
                    className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                  >
                    <Trash2 size={12} />
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
