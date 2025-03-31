'use client';

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { Button } from '@learnify/design-system/components/ui/button';
import { Plus } from 'lucide-react';
import { ChapterItem } from './chapter-item';
import { HoverAddButton } from './hover-add-button';
import { type Chapter, ContentType } from './types';
import { useCurriculum } from './use-curriculum';

export function CurriculumBuilder() {
  const initialChapters: Chapter[] = [
    {
      id: '1',
      title: 'Introduction to Programming',
      description: 'Learn the basics of programming',
      displayOrder: 0,
      isEditing: false,
      lessons: [
        {
          id: '1',
          title: 'Getting Started',
          description: 'Introduction to the course',
          contentType: ContentType.VIDEO,
          displayOrder: 0,
          state: 'view',
          resources: [],
          isExpanded: false,
        },
        {
          id: '2',
          title: 'Setting Up Your Environment',
          description: 'Install necessary tools',
          contentType: ContentType.DOCUMENT,
          displayOrder: 1,
          state: 'view',
          resources: [],
          isExpanded: false,
        },
        {
          id: '3',
          title: 'Your First Program',
          description: 'Write a simple program',
          contentType: ContentType.VIDEO,
          displayOrder: 2,
          state: 'view',
          resources: [],
          isExpanded: false,
        },
      ],
    },
    {
      id: '2',
      title: 'Advanced Concepts',
      description: 'Dive deeper into programming concepts',
      displayOrder: 1,
      isEditing: false,
      lessons: [
        {
          id: '4',
          title: 'Object-Oriented Programming',
          description: 'Learn about OOP principles',
          contentType: ContentType.VIDEO,
          displayOrder: 0,
          state: 'view',
          resources: [],
          isExpanded: false,
        },
      ],
    },
  ];

  const {
    chapters,
    isDragging,
    handleUpdateChapter,
    handleDeleteChapter,
    handleAddChapter,
    handleToggleLesson,
    handleToggleLessonExpand,
    handleAddLesson,
    handleUpdateLesson,
    handleDeleteLesson,
    handleSelectContent,
    handleLessonDescription,
    handleLessonResources,
    handleLessonDescriptionSave,
    handleLessonResourcesSave,
    handleDragStart,
    handleDragEnd,
  } = useCurriculum(initialChapters);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  return (
    <div className={`mx-auto max-w-4xl ${isDragging ? 'is-dragging' : ''}`}>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={chapters.map((chapter) => `chapter-${chapter.id}`)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-2">
            {chapters.map((chapter, index) => (
              <div key={chapter.id} className="chapter-container">
                <ChapterItem
                  chapter={chapter}
                  chapterIndex={index}
                  onUpdate={handleUpdateChapter}
                  onDelete={handleDeleteChapter}
                  onAddLesson={handleAddLesson}
                  onUpdateLesson={handleUpdateLesson}
                  onDeleteLesson={handleDeleteLesson}
                  onToggleLesson={handleToggleLesson}
                  onSelectContent={handleSelectContent}
                  onLessonDescription={handleLessonDescription}
                  onLessonResources={handleLessonResources}
                  onLessonDescriptionSave={handleLessonDescriptionSave}
                  onLessonResourcesSave={handleLessonResourcesSave}
                  onToggleLessonExpand={handleToggleLessonExpand}
                />
                {index < chapters.length - 1 && (
                  <HoverAddButton
                    onClick={() => handleAddChapter(chapter.id)}
                    type="chapter"
                  />
                )}
              </div>
            ))}
          </div>
        </SortableContext>
      </DndContext>
      {chapters.length === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-md border border-dashed p-8 text-center">
          <h3 className="mb-2 font-medium text-lg">No Chapters Yet</h3>
          <p className="mb-4 text-muted-foreground text-sm">
            Start building your curriculum by adding your first chapter.
          </p>
          <Button
            variant="default"
            size="sm"
            onClick={() => handleAddChapter()}
          >
            <Plus size={16} className="mr-1" />
            Add Chapter
          </Button>
        </div>
      ) : (
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleAddChapter()}
          className="mt-4 text-white"
        >
          <Plus size={16} className="mr-1" />
          Chapter
        </Button>
      )}
    </div>
  );
}
