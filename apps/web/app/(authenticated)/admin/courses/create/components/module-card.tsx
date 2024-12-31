'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@learnify/design-system/components/ui/collapsible';
import { ChevronRight, Edit, MoreVertical, Plus, Trash } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@learnify/design-system/components/ui/dropdown-menu';
import { useState } from 'react';

interface CourseModule {
  id: number;
  title: string;
  description?: string;
  courseId: string;
  order: number;
  chapters: Array<{
    id: number;
    title: string;
    description?: string;
    isPreview: boolean;
    moduleId: number;
    order: number;
  }>;
}

interface ModuleCardProps {
  module: CourseModule;
  onEdit: () => void;
  onDelete: () => void;
  onAddChapter: () => void;
  onEditChapter: (chapter: CourseModule['chapters'][0]) => void;
  onDeleteChapter: (chapterId: number) => void;
}

export function ModuleCard({
  module,
  onEdit,
  onDelete,
  onAddChapter,
  onEditChapter,
  onDeleteChapter,
}: ModuleCardProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="rounded-lg border bg-card">
      <div className="flex items-center justify-between p-4">
        <div className="flex items-center gap-3">
          <CollapsibleTrigger
            onClick={() => setIsOpen(!isOpen)}
            className="flex items-center gap-2 hover:text-primary"
          >
            <ChevronRight
              className={`h-4 w-4 transition-transform ${
                isOpen ? 'rotate-90' : ''
              }`}
            />
            <span className="font-medium">{module.title}</span>
          </CollapsibleTrigger>
          <span className="text-muted-foreground text-sm">
            {module.chapters.length} {module.chapters.length === 1 ? 'Chapter' : 'Chapters'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onAddChapter}
          >
            <Plus className="h-4 w-4" />
            <span className="ml-2">Add Chapter</span>
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onEdit}>
                <Edit className="mr-2 h-4 w-4" />
                Edit Module
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={onDelete}
                className="text-destructive"
              >
                <Trash className="mr-2 h-4 w-4" />
                Delete Module
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleContent>
          <div className="border-t px-4 py-3">
            {module.chapters.length > 0 ? (
              <ul className="space-y-2">
                {module.chapters.map((chapter, index) => (
                  <li
                    key={chapter.id}
                    className="flex items-center justify-between rounded-md border bg-card p-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full border text-xs">
                        {index + 1}
                      </span>
                      <span>{chapter.title}</span>
                      {chapter.isPreview && (
                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-primary text-xs">
                          Preview
                        </span>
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
                      >
                        <Trash className="h-4 w-4" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className='text-center text-muted-foreground text-sm'>
                No chapters added yet. Click the "Add Chapter" button to get started.
              </p>
            )}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
