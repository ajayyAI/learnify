'use client';

import { Card, CardContent } from '@learnify/design-system/components/ui/card';
import { Input } from '@learnify/design-system/components/ui/input';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import { Button } from '@learnify/design-system/components/ui/button';
import { DragHandleDots2Icon } from '@radix-ui/react-icons';
import {
  ChevronDown,
  ChevronRight,
  Pencil,
  PlusCircle,
  Trash2,
  Video,
} from 'lucide-react';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@learnify/design-system/components/ui/collapsible';
import { Badge } from '@learnify/design-system/components/ui/badge';
import type { Chapter, Module } from './types';
import { FormLabel } from '@learnify/design-system/components/ui/form';

interface ModuleCardProps {
  module: Module;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdateModule: (data: Partial<Module>) => void;
  onAddChapter: () => void;
  onEditChapter: (chapter: Chapter) => void;
  onDeleteModule: () => void;
  onDeleteChapter: (chapterId: number) => void;
  // biome-ignore lint/suspicious/noExplicitAny: <explanation>
  dragHandleProps?: any;
}

export function ModuleCard({
  module,
  isOpen,
  onOpenChange,
  onUpdateModule,
  onAddChapter,
  onEditChapter,
  onDeleteModule,
  onDeleteChapter,
  dragHandleProps,
}: ModuleCardProps) {
  return (
    <Card className="bg-card">
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
          <div {...dragHandleProps} className="mt-3 cursor-move">
            <DragHandleDots2Icon className="h-5 w-5 text-muted-foreground" />
          </div>
          <div className="flex-1">
            <Collapsible open={isOpen} onOpenChange={onOpenChange}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CollapsibleTrigger asChild>
                    <Button variant="ghost" size="sm" className="p-1">
                      {isOpen ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </Button>
                  </CollapsibleTrigger>
                  <div className="flex-1">
                    <Input
                      value={module.title}
                      onChange={(e) =>
                        onUpdateModule({ title: e.target.value })
                      }
                      placeholder="Module Title"
                      className='max-w-md border-none bg-transparent px-0 font-medium text-lg focus-visible:ring-0'
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">
                    {module.chapters.length} Chapter{module.chapters.length !== 1 && 's'}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={onDeleteModule}
                    className="h-8 w-8 p-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <CollapsibleContent className="space-y-6 pt-4">
                <div className="space-y-2">
                  <FormLabel>Module Description</FormLabel>
                  <Textarea
                    value={module.description}
                    onChange={(e) =>
                      onUpdateModule({ description: e.target.value })
                    }
                    placeholder="Describe what students will learn in this module"
                    className="min-h-[100px] resize-none"
                  />
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className='font-medium text-sm'>Chapters</h3>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={onAddChapter}
                      className="h-8"
                    >
                      <PlusCircle className="mr-2 h-4 w-4" />
                      Add Chapter
                    </Button>
                  </div>

                  <div className="space-y-2">
                    {module.chapters.map((chapter) => (
                      <div
                        key={chapter.id}
                        className="flex items-center justify-between rounded-lg border bg-card p-3 shadow-sm"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                            <Video className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <h4 className="font-medium">{chapter.title}</h4>
                            {chapter.description && (
                              <p className='text-muted-foreground text-sm'>
                                {chapter.description}
                              </p>
                            )}
                          </div>
                          {chapter.isPreview && (
                            <Badge variant="secondary" className="ml-2">
                              Preview
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onEditChapter(chapter)}
                            className="h-8 w-8 p-0"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onDeleteChapter(chapter.id)}
                            className="h-8 w-8 p-0"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
