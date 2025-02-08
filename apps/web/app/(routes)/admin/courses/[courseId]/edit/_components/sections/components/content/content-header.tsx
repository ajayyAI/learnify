'use client';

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
import type { Content } from '@learnify/types';
import { ContentType } from '@learnify/types';
import { TrashIcon } from 'lucide-react';

const contentTypes = [
  { value: ContentType.VIDEO, label: 'Video' },
  { value: ContentType.QUIZ, label: 'Quiz' },
  { value: ContentType.DOCUMENT, label: 'Document' },
  { value: ContentType.ASSIGNMENT, label: 'Assignment' },
];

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
        <Input
          value={content.title}
          onChange={(e) => {
            onUpdate({ title: e.target.value });
          }}
          placeholder="Enter lecture title"
          className="h-8 border-input bg-transparent px-3 text-sm shadow-sm focus-visible:ring-0"
        />
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <Select
          disabled
          defaultValue={content.type}
          onValueChange={(value) => {
            onUpdate({ type: value as ContentType });
          }}
        >
          <SelectTrigger className="h-8 w-[120px] border-input bg-transparent text-sm shadow-sm focus:ring-0">
            <SelectValue placeholder="Select type" />
          </SelectTrigger>
          <SelectContent key={`${content.id}-type-select`}>
            {contentTypes.map((type) => (
              <SelectItem
                key={type.value}
                value={type.value}
                className="text-sm"
              >
                {type.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={onDelete}
                className="h-7 w-7"
              >
                <TrashIcon className="text-muted-foreground hover:text-destructive" />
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
