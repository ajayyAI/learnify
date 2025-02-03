'use client';

import { Draggable } from '@hello-pangea/dnd';
import {
  ChevronDownIcon,
  DragHandleDots2Icon,
  TrashIcon,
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@learnify/design-system/components/ui/tooltip';
import { cn } from '@learnify/design-system/lib/utils';
import { FolderIcon } from 'lucide-react';
import type { SectionCardProps } from '../../types';
import { SectionDescription, SectionForm } from './section-form';

export function SectionCard({
  section,
  index,
  isExpanded,
  isPending,
  onToggleExpand,
  onUpdate,
  onDelete,
  children,
}: SectionCardProps) {
  return (
    <Draggable draggableId={section.id} index={index}>
      {(provided, snapshot) => (
        <Card
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={cn(
            'group relative border transition-all duration-200',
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
                <div className="relative flex h-8 w-8 items-center justify-center rounded-md bg-primary/10">
                  <Badge
                    variant="default"
                    className="-right-2 -top-2 absolute flex h-4 w-4 items-center justify-center p-0 text-[10px]"
                  >
                    {index + 1}
                  </Badge>
                  <FolderIcon className="h-4 w-4 text-primary" />
                </div>
              </div>

              <div className="flex-1">
                <SectionForm section={section} onUpdate={onUpdate} />
              </div>

              <div className="flex items-center gap-2">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          onDelete();
                        }}
                        type="button"
                        className="h-8 w-8 rounded-md transition-colors hover:bg-destructive/10 hover:text-destructive"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="left" align="center">
                      <p className="text-sm">Delete section</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onToggleExpand();
                  }}
                  type="button"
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
                <SectionDescription section={section} onUpdate={onUpdate} />
                {children}
              </CardContent>
            </CollapsibleContent>
          </Collapsible>
        </Card>
      )}
    </Draggable>
  );
}
