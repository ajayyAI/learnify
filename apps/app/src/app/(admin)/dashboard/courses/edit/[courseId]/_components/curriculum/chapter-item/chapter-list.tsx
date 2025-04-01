import type { ContentType } from '@/types';
import { ChapterItem } from '.';
import { HoverAddButton } from '../hover-add-button';
import type { Chapter, Lesson } from '../types';

interface ChapterListProps {
  chapters: Chapter[];
  onAddChapter: (afterChapterId?: string) => void;
  onUpdateChapter: (id: string, updates: Partial<Chapter>) => void;
  onDeleteChapter: (id: string) => void;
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
  onCancel: (id: string) => void;
  isDragging: boolean;
}

export function ChapterList({
  chapters,
  onAddChapter,
  onUpdateChapter,
  onDeleteChapter,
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
  onCancel,
  isDragging,
}: ChapterListProps) {
  return (
    <div className="space-y-2">
      {chapters.map((chapter, index) => (
        <div key={chapter.id} className="chapter-container">
          <ChapterItem
            chapter={chapter}
            chapterIndex={index}
            onUpdate={onUpdateChapter}
            onDelete={onDeleteChapter}
            onAddLesson={onAddLesson}
            onUpdateLesson={onUpdateLesson}
            onDeleteLesson={onDeleteLesson}
            onToggleLesson={onToggleLesson}
            onSelectContent={onSelectContent}
            onLessonDescription={onLessonDescription}
            onLessonResources={onLessonResources}
            onLessonDescriptionSave={onLessonDescriptionSave}
            onLessonResourcesSave={onLessonResourcesSave}
            onToggleLessonExpand={onToggleLessonExpand}
            onCancel={onCancel}
            isDragging={isDragging}
          />
          {index < chapters.length - 1 && (
            <div className="relative z-10 my-2 h-6 overflow-visible">
              {!isDragging && (
                <HoverAddButton
                  onClick={() => onAddChapter(chapter.id)}
                  type="chapter"
                />
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
