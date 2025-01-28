'use client';

import { TrashIcon } from '@radix-ui/react-icons';
import { Badge } from '@learnify/design-system/components/ui/badge';
import { Button } from '@learnify/design-system/components/ui/button';
import { Input } from '@learnify/design-system/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@learnify/design-system/components/ui/select';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@learnify/design-system/components/ui/tooltip';
import { type Content, ContentType } from '@learnify/types';
import { EyeIcon, Lock, LockOpen } from 'lucide-react';
import { getContentTypeIcon } from '../../utils/content-utils';

interface ContentHeaderProps {
  content: Content;
  onUpdate: (updates: Partial<Content>) => void;
  onDelete: () => void;
}

export function ContentHeader({
  content,
  onUpdate,
  onDelete,
}: ContentHeaderProps) {
  return (
    <div className="flex min-w-0 flex-1 items-center justify-between gap-4">
      <div className="flex min-w-0 flex-1 items-center space-x-3">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary/10">
          <span role="img" aria-label={content.type}>
            {getContentTypeIcon(content.type)}
          </span>
        </div>
        <Input
          value={content.title}
          onChange={(e) =>
            onUpdate({ type: content.type, title: e.target.value })
          }
          placeholder="Content title"
          className="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm ring-offset-background transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <div className="hidden items-center gap-2 sm:flex">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Badge
                  variant={content.isPreview ? 'default' : 'outline'}
                  className="h-7 cursor-pointer whitespace-nowrap px-2.5 transition-colors hover:bg-primary/90"
                  onClick={() =>
                    onUpdate({
                      type: content.type,
                      isPreview: !content.isPreview,
                    })
                  }
                >
                  <EyeIcon className="mr-1 h-3 w-3" />
                  Preview
                </Badge>
              </TooltipTrigger>
              <TooltipContent side="left" align="center">
                <p className="text-sm">
                  {content.isPreview
                    ? 'Preview enabled - Content visible to non-enrolled users'
                    : 'Preview disabled - Content hidden from non-enrolled users'}
                </p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Badge
                  variant={content.isFree ? 'default' : 'outline'}
                  className="h-7 cursor-pointer whitespace-nowrap px-2.5 transition-colors hover:bg-primary/90"
                  onClick={() =>
                    onUpdate({
                      type: content.type,
                      isFree: !content.isFree,
                    })
                  }
                >
                  {content.isFree ? (
                    <LockOpen className="mr-1 h-3 w-3" />
                  ) : (
                    <Lock className="mr-1 h-3 w-3" />
                  )}
                  {content.isFree ? 'Free' : 'Premium'}
                </Badge>
              </TooltipTrigger>
              <TooltipContent side="left" align="center">
                <p className="text-sm">
                  {content.isFree
                    ? 'Free content - Available to all users'
                    : 'Premium content - Only for enrolled users'}
                </p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        <Select
          value={content.type}
          onValueChange={(value) => onUpdate({ type: value as ContentType })}
        >
          <SelectTrigger className="h-7 w-[140px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.values(ContentType).map((type) => (
              <SelectItem
                key={type}
                value={type}
                className="flex items-center gap-2"
              >
                <span role="img" aria-label={type} className="text-base">
                  {getContentTypeIcon(type)}
                </span>
                {type}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={onDelete}
                className="h-7 w-7"
              >
                <TrashIcon className="h-4 w-4 text-muted-foreground hover:text-destructive" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">
              <p className="text-sm">Delete content</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  );
}
