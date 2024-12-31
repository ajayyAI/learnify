'use client';

import { Draggable, Droppable } from '@hello-pangea/dnd';
import { Button } from '@learnify/design-system/components/ui/button';
import { FileText, Pencil, Trash2 } from 'lucide-react';
import type { Chapter } from './types';

interface ChapterListProps {
  moduleId: number;
  chapters: Chapter[];
  editingChapterId: number | null;
  onEditChapter: (chapter: Chapter) => void;
  onDeleteChapter: (chapterId: number) => void;
}

export function ChapterList({
  moduleId,
  chapters,
  editingChapterId,
  onEditChapter,
  onDeleteChapter,
}: ChapterListProps) {
  return (
    <Droppable droppableId={`chapter-list-${moduleId}`} type="chapter">
      {(provided) => (
        <div
          {...provided.droppableProps}
          ref={provided.innerRef}
          className="space-y-2"
        >
          {chapters.map((chapter, chapterIndex) => (
            <Draggable
              key={chapter.id}
              draggableId={`${moduleId}-${chapter.id}`}
              index={chapterIndex}
            >
              {(provided) => (
                <div
                  ref={provided.innerRef}
                  {...provided.draggableProps}
                  {...provided.dragHandleProps}
                  className="group flex items-center justify-between rounded-lg border bg-card p-3 shadow-sm transition-colors hover:border-primary/50"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
                      <FileText className="h-4 w-4 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="truncate font-medium">{chapter.title}</h4>
                      {chapter.description && (
                        <p className="mt-0.5 line-clamp-1 text-muted-foreground text-sm">
                          {chapter.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="ml-4 flex items-center gap-2">
                    {chapter.isPreview && (
                      <span className="whitespace-nowrap rounded-full bg-primary/10 px-2 py-0.5 text-primary text-xs">
                        Preview
                      </span>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.preventDefault();
                        onEditChapter(chapter);
                      }}
                      className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100"
                    >
                      <Pencil className="h-4 w-4" />
                      <span className="sr-only">Edit chapter</span>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.preventDefault();
                        onDeleteChapter(chapter.id);
                      }}
                      className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span className="sr-only">Delete chapter</span>
                    </Button>
                  </div>
                </div>
              )}
            </Draggable>
          ))}
          {provided.placeholder}
        </div>
      )}
    </Droppable>
  );
}
