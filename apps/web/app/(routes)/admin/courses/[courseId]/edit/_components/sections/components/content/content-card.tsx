'use client';

import { Draggable } from '@hello-pangea/dnd';
import {
  ChevronDownIcon,
  DragHandleDots2Icon,
  VideoIcon,
} from '@radix-ui/react-icons';
import { Badge } from '@learnify/design-system/components/ui/badge';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
} from '@learnify/design-system/components/ui/card';
import {
  Collapsible,
  CollapsibleContent,
} from '@learnify/design-system/components/ui/collapsible';
import { cn } from '@learnify/design-system/lib/utils';
import type { Content, Section } from '@learnify/types';
import { ContentForm } from './content-form';
import { ContentHeader } from './content-header';

interface ContentCardProps {
  section: Section;
  content: Content;
  index: number;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onUpdate: (updates: Partial<Content>) => void;
  onDelete: () => void;
  isPending: boolean;
}

export function ContentCard({
  section,
  content,
  index,
  isExpanded,
  onToggleExpand,
  onUpdate,
  onDelete,
  isPending,
}: ContentCardProps) {
  return (
    <Draggable
      draggableId={`${section.id}-content-${content.id}`}
      index={index}
    >
      {(provided, snapshot) => (
        <Card
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={cn(
            'group relative ml-8 border transition-all duration-200',
            snapshot.isDragging
              ? 'border-primary/50 shadow-lg ring-2 ring-primary/10'
              : 'hover:border-muted-foreground/20',
            'focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/10'
          )}
        >
          <Collapsible open={isExpanded} onOpenChange={onToggleExpand}>
            <CardHeader className="relative flex flex-row items-center gap-3 bg-muted/5 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <div
                  {...provided.dragHandleProps}
                  className="flex h-8 w-8 cursor-move items-center justify-center rounded-md transition-colors hover:bg-muted/50"
                >
                  <DragHandleDots2Icon className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-primary" />
                </div>
                <div className="relative flex h-8 w-8 items-center justify-center rounded-md bg-primary/5">
                  <Badge
                    variant="secondary"
                    className="-right-2 -top-2 absolute flex h-4 w-4 items-center justify-center p-0 text-[10px]"
                  >
                    {index + 1}
                  </Badge>
                  <VideoIcon className="h-4 w-4 text-primary" />
                </div>
              </div>

              <div className="flex-1">
                <ContentHeader
                  content={content}
                  onUpdate={onUpdate}
                  onDelete={onDelete}
                />
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onToggleExpand}
                  className="h-8 w-8 rounded-md transition-colors hover:bg-muted/50"
                >
                  <ChevronDownIcon
                    className={cn(
                      'h-4 w-4 text-muted-foreground transition-transform duration-200',
                      isExpanded && 'rotate-180'
                    )}
                  />
                </Button>
              </div>
            </CardHeader>

            <CollapsibleContent>
              <CardContent className="space-y-4 px-4 py-4">
                <ContentForm content={content} onUpdate={onUpdate} />
              </CardContent>
            </CollapsibleContent>
          </Collapsible>
        </Card>
      )}
    </Draggable>
  );
}
