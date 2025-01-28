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
            'group relative border-2 transition-all duration-200',
            snapshot.isDragging
              ? 'border-primary shadow-lg'
              : 'border-muted hover:border-muted-foreground/25',
            'focus-within:border-primary'
          )}
        >
          <Collapsible open={isExpanded} onOpenChange={onToggleExpand}>
            <CardHeader className="relative flex flex-row items-start gap-3 bg-muted/5 px-4 py-3">
              <div className="flex items-center gap-2 pt-[5px]">
                <div
                  {...provided.dragHandleProps}
                  className="flex h-7 w-7 cursor-move items-center justify-center rounded-md hover:bg-muted"
                >
                  <DragHandleDots2Icon className="h-4 w-4 text-muted-foreground hover:text-primary" />
                </div>
                <div className="relative flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                  <Badge
                    variant="default"
                    className="-top-2 -right-2 absolute h-4 w-4 p-1 text-[10px] leading-4"
                  >
                    {index + 1}
                  </Badge>
                  <FolderIcon className="h-4 w-4 text-primary" />
                </div>
              </div>

              <div className="flex-1">
                <SectionForm section={section} onUpdate={onUpdate} />
              </div>

              <div className="flex items-center gap-2 pt-[5px]">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={onDelete}
                        className="h-7 w-7 rounded-md hover:bg-destructive/10 hover:text-destructive"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="left">
                      <p className="text-sm">Delete section</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onToggleExpand}
                  className="h-7 w-7 rounded-md hover:bg-muted"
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
              <CardContent className="space-y-4 px-4 pt-4">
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
