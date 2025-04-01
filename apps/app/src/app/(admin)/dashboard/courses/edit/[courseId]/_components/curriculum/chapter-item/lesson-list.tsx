import type { ContentType } from '@/types';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { Button } from '@learnify/design-system/components/ui/button';
import { Plus } from 'lucide-react';
import { HoverAddButton } from '../hover-add-button';
import { LessonItem } from '../lesson-item';
import type { Chapter, Lesson } from '../types';

interface LessonListProps {
  chapter: Chapter;
  onAddLesson: (chapterId: string, afterLessonId?: string) => void;
  onUpdateLesson: (
    chapterId: string,
    lessonId: string,
    updates: Partial<Lesson>
  ) => void;
  onDeleteLesson: (chapterId: string, lessonId: string) => void;
  onToggleLesson: (chapterId: string, lessonId: string) => void;
  onSelectContent: (
    chapterId: string,
    lessonId: string,
    contentType?: ContentType
  ) => void;
  onLessonDescription: (chapterId: string, lessonId: string) => void;
  onLessonResources: (chapterId: string, lessonId: string) => void;
  onLessonDescriptionSave: (
    chapterId: string,
    lessonId: string,
    description: string
  ) => void;
  onLessonResourcesSave: (
    chapterId: string,
    lessonId: string,
    resources: Lesson['resources']
  ) => void;
  onToggleLessonExpand: (chapterId: string, lessonId: string) => void;
  isDragging: boolean;
}

export function LessonList({
  chapter,
  onAddLesson,
  onUpdateLesson,
  onDeleteLesson,
  onToggleLesson,
  onSelectContent,
  onLessonDescription,
  onLessonResources,
  onLessonDescriptionSave,
  onLessonResourcesSave,
  onToggleLessonExpand,
  isDragging,
}: LessonListProps) {
  return (
    <div className="p-2">
      <SortableContext
        items={chapter.lessons.map((lesson) => `lesson-${lesson.id}`)}
        strategy={verticalListSortingStrategy}
      >
        {chapter.lessons.map((lesson, lessonIndex) => (
          <div key={lesson.id} className="relative px-4">
            <LessonItem
              chapter={chapter}
              lesson={lesson}
              lessonIndex={lessonIndex}
              onToggle={onToggleLesson}
              onUpdate={onUpdateLesson}
              onDelete={onDeleteLesson}
              onSelectContent={onSelectContent}
              onLessonDescription={onLessonDescription}
              onLessonResources={onLessonResources}
              onLessonDescriptionSave={onLessonDescriptionSave}
              onLessonResourcesSave={onLessonResourcesSave}
              onToggleExpand={onToggleLessonExpand}
            />
            {lessonIndex < chapter.lessons.length - 1 && (
              <div className="relative z-10 my-2 h-6 overflow-visible">
                {!isDragging && (
                  <HoverAddButton
                    onClick={() => onAddLesson(chapter.id, lesson.id)}
                    type="lesson"
                  />
                )}
              </div>
            )}
          </div>
        ))}
      </SortableContext>
      {chapter.lessons.length === 0 && (
        <div className="flex justify-center py-4 text-muted-foreground text-sm">
          No lessons yet. Add your first lesson below.
        </div>
      )}
      <Button
        variant="outline"
        size="sm"
        className="my-2 ml-4"
        onClick={() => onAddLesson(chapter.id)}
      >
        <Plus size={16} className="mr-1" />
        Add Lesson
      </Button>
    </div>
  );
}
