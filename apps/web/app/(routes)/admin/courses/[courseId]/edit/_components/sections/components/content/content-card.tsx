'use client';

import { Draggable } from '@hello-pangea/dnd';
import { ChevronDownIcon, DragHandleDots2Icon } from '@radix-ui/react-icons';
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
}

export function ContentCard({
  section,
  content,
  index,
  isExpanded,
  onToggleExpand,
  onUpdate,
  onDelete,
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
            'group relative ml-6 border-2 transition-all duration-200',
            snapshot.isDragging
              ? 'border-primary shadow-lg'
              : 'border-muted hover:border-muted-foreground/25',
            'focus-within:border-primary'
          )}
        >
          <Collapsible open={isExpanded} onOpenChange={onToggleExpand}>
            <CardHeader className="relative flex flex-row items-center gap-3 bg-muted/5 px-4 py-3">
              <div className="flex items-center gap-2">
                <div {...provided.dragHandleProps} className="cursor-move">
                  <DragHandleDots2Icon className="h-4 w-4 text-muted-foreground hover:text-primary" />
                </div>
              </div>

              <div className="flex-1">
                <ContentHeader
                  content={content}
                  onUpdate={onUpdate}
                  onDelete={onDelete}
                />
              </div>

              <Button
                variant="ghost"
                size="icon"
                onClick={onToggleExpand}
                className="h-7 w-7 rounded-full hover:bg-muted"
              >
                <ChevronDownIcon
                  className={cn(
                    'h-4 w-4 text-muted-foreground transition-transform duration-200',
                    isExpanded && 'rotate-180'
                  )}
                />
              </Button>
            </CardHeader>

            <CollapsibleContent>
              <CardContent className="space-y-4 px-4 pt-4">
                <ContentForm content={content} onUpdate={onUpdate} />
              </CardContent>
            </CollapsibleContent>
          </Collapsible>
        </Card>
      )}
    </Draggable>
  );
}
