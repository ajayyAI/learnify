'use client';

import { Draggable, Droppable } from '@hello-pangea/dnd';
import { Badge } from '@learnify/design-system/components/ui/badge';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@learnify/design-system/components/ui/collapsible';
import { ChevronRight, Edit, Plus, Trash } from 'lucide-react';
import { useState } from 'react';
import type { Module } from '../types';

interface ModuleCardProps {
  module: Module;
  index: number;
  onEdit: () => void;
  onDelete: () => void;
  onAddChapter: () => void;
  onEditChapter: (chapter: Module['chapters'][0]) => void;
  onDeleteChapter: (chapterId: number) => void;
}

export function ModuleCard({
  module,
  index,
  onEdit,
  onDelete,
  onAddChapter,
  onEditChapter,
  onDeleteChapter,
}: ModuleCardProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Draggable draggableId={`module-${module.id}`} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={`${snapshot.isDragging ? 'opacity-50' : ''}`}
        >
          <Collapsible open={isOpen} onOpenChange={setIsOpen}>
            <div className="rounded-lg border bg-card">
              <div className="flex items-center justify-between p-4">
                <div className="flex items-center gap-3">
                  <div {...provided.dragHandleProps} className="cursor-move">
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 16 16"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      role="img"
                      aria-label="drag handle"
                    >
                      <path
                        d="M4 6C5.10457 6 6 5.10457 6 4C6 2.89543 5.10457 2 4 2C2.89543 2 2 2.89543 2 4C2 5.10457 2.89543 6 4 6Z"
                        fill="currentColor"
                      />
                      <path
                        d="M12 6C13.1046 6 14 5.10457 14 4C14 2.89543 13.1046 2 12 2C10.8954 2 10 2.89543 10 4C10 5.10457 10.8954 6 12 6Z"
                        fill="currentColor"
                      />
                      <path
                        d="M4 14C5.10457 14 6 13.1046 6 12C6 10.8954 5.10457 10 4 10C2.89543 10 2 10.8954 2 12C2 13.1046 2.89543 14 4 14Z"
                        fill="currentColor"
                      />
                      <path
                        d="M12 14C13.1046 14 14 13.1046 14 12C14 10.8954 13.1046 10 12 10C10.8954 10 10 10.8954 10 12C10 13.1046 10.8954 14 12 14Z"
                        fill="currentColor"
                      />
                    </svg>
                  </div>
                  <CollapsibleTrigger className="flex items-center gap-2 hover:text-primary">
                    <ChevronRight
                      className={`h-4 w-4 transition-transform ${
                        isOpen ? 'rotate-90' : ''
                      }`}
                    />
                    <span className="font-medium">{module.title}</span>
                  </CollapsibleTrigger>
                  <Badge variant="secondary" className="text-xs">
                    {module.chapters.length}{' '}
                    {module.chapters.length === 1 ? 'Chapter' : 'Chapters'}
                  </Badge>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onAddChapter}
                    className="gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    Add Chapter
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onEdit}
                    className="gap-2"
                  >
                    <Edit className="h-4 w-4" />
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onDelete}
                    className="text-destructive"
                  >
                    <Trash className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <CollapsibleContent>
                <Droppable droppableId={`module-${index}`} type="chapter">
                  {(provided) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className="space-y-2 p-4 pt-0"
                    >
                      {module.chapters.length > 0 ? (
                        module.chapters.map((chapter, chapterIndex) => (
                          <Draggable
                            key={chapter.id}
                            draggableId={`chapter-${chapter.id}`}
                            index={chapterIndex}
                          >
                            {(provided, snapshot) => (
                              <div
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                                className={`flex items-center justify-between rounded-lg border bg-background p-3 ${
                                  snapshot.isDragging ? 'opacity-50' : ''
                                }`}
                              >
                                <div className="flex items-center gap-3">
                                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-muted font-medium text-xs">
                                    {chapterIndex + 1}
                                  </span>
                                  <span>{chapter.title}</span>
                                  {chapter.isPreview && (
                                    <Badge
                                      variant="secondary"
                                      className="text-xs"
                                    >
                                      Preview
                                    </Badge>
                                  )}
                                </div>
                                <div className="flex items-center gap-2">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => onEditChapter(chapter)}
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => onDeleteChapter(chapter.id)}
                                    className="text-destructive"
                                  >
                                    <Trash className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>
                            )}
                          </Draggable>
                        ))
                      ) : (
                        <div className="rounded-lg border bg-muted/50 p-4 text-center text-muted-foreground text-sm">
                          No chapters added yet. Click the "Add Chapter" button
                          to get started.
                        </div>
                      )}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </CollapsibleContent>
            </div>
          </Collapsible>
        </div>
      )}
    </Draggable>
  );
}
