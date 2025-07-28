'use client';

import { Button } from '@/components/ui/button';
import { useAdminCourse } from '@/hooks/course-form/use-admin-course';
import { PublishStatus } from '@/types';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { BookOpen, Plus } from 'lucide-react';
import type React from 'react';
import { useCallback, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useFieldArray } from 'react-hook-form';
import { useCourseForm } from '../../shared/course-edit/form-context';
import FormSection from '../../shared/form-section';
import ChapterItem from './chapter-item';
import ContentTypeSidebar from './content-type-sidebar';
import CourseOutlinePreview from './course-outline-preview';
import { LessonPublishingManager } from './lesson-publishing-manager';

const CurriculumStep: React.FC = () => {
  const { form, courseId } = useCourseForm();
  const { data: courseData } = useAdminCourse(courseId);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draggedItem, setDraggedItem] = useState<{
    type: 'chapter' | 'lesson';
    // biome-ignore lint/suspicious/noExplicitAny: <explanation>
    item: any;
    sourceIndex?: number;
    sourceChapterIndex?: number;
  } | null>(null);

  const {
    fields: chapterFields,
    append: appendChapter,
    remove: removeChapter,
    move: moveChapter,
  } = useFieldArray({
    control: form.control,
    name: 'curriculum.chapters',
    keyName: 'formId',
  });

  // Optimized sensors for better drag experience
  const sensors = useSensors(
    useSensor(MouseSensor, {
      // Require the mouse to move by 10 pixels before activating
      activationConstraint: {
        distance: 10,
      },
    }),
    useSensor(TouchSensor, {
      // Press delay of 250ms, with tolerance of 5px of movement
      activationConstraint: {
        delay: 250,
        tolerance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const { active } = event;
      setActiveId(active.id as string);

      const chapters = form.getValues('curriculum.chapters');
      const activeIdStr = active.id.toString();

      // Only handle chapter dragging at this level
      if (activeIdStr.startsWith('chapter-')) {
        const chapterIndex = Number.parseInt(activeIdStr.split('-')[1]);
        const chapter = chapters[chapterIndex];
        if (chapter) {
          setDraggedItem({
            type: 'chapter',
            item: chapter,
            sourceIndex: chapterIndex,
          });
        }
      }
    },
    [form]
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;

      setActiveId(null);
      setDraggedItem(null);

      if (!over || active.id === over.id) {
        return;
      }

      const activeIdStr = active.id.toString();
      const overIdStr = over.id.toString();

      // Only handle chapter reordering at this level
      if (
        activeIdStr.startsWith('chapter-') &&
        overIdStr.startsWith('chapter-')
      ) {
        const oldIndex = Number.parseInt(activeIdStr.split('-')[1]);
        const newIndex = Number.parseInt(overIdStr.split('-')[1]);

        if (oldIndex !== newIndex && oldIndex >= 0 && newIndex >= 0) {
          moveChapter(oldIndex, newIndex);
        }
      }
    },
    [moveChapter]
  );

  const addChapter = useCallback(() => {
    const newChapter = {
      id: `chapter-${Date.now()}`,
      title: 'New Chapter',
      description: 'Chapter description',
      lessons: [],
      order: chapterFields.length + 1,
    };
    appendChapter(newChapter);
  }, [appendChapter, chapterFields.length]);

  // Only generate chapter IDs for the main sortable context
  const chapterIds = useMemo(() => {
    return chapterFields.map((_, index) => `chapter-${index}`);
  }, [chapterFields]);

  // Watch chapters for the preview
  const chapters = form.watch('curriculum.chapters') || [];

  // For lesson publishing, use data from React Query cache to get real-time updates
  const allLessons =
    courseData?.chapters.flatMap((chapter) => chapter.lessons) || [];

  // Enhanced drag overlay component with proper portal rendering
  const renderDragOverlay = () => {
    if (!activeId || !draggedItem) return null;

    if (draggedItem.type === 'chapter') {
      return (
        <div
          className="rounded-xl border-2 border-primary bg-card/95 p-4 shadow-2xl backdrop-blur-sm"
          data-overlay="true"
          style={{
            width: '400px', // Fixed width for consistency
            maxWidth: '90vw',
          }}
        >
          <div className="flex items-center space-x-2">
            <BookOpen size={16} className="text-primary" />
            <h3 className="font-semibold text-foreground">
              {draggedItem.item.title}
            </h3>
          </div>
          <p className="mt-1 text-muted-foreground text-sm">
            {draggedItem.item.description}
          </p>
          <div className="mt-2 text-muted-foreground text-xs">
            {draggedItem.item.lessons?.length || 0} lessons
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-4">
      {/* Main Content Area */}
      <div className="lg:col-span-3">
        <FormSection
          title="Content Structure"
          description="Organize your course content into chapters and lessons. Drag and drop to reorder."
          icon={<BookOpen size={20} />}
          className="rounded-xl border-2 bg-card/50 backdrop-blur-sm"
        >
          <div className="space-y-6">
            {/* Chapter-level DND Context */}
            <div
              data-dnd-context="chapters"
              className={activeId ? 'dnd-active' : ''}
            >
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                modifiers={[restrictToVerticalAxis]}
              >
                <SortableContext
                  items={chapterIds}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="space-y-4">
                    {chapterFields.map((chapter, index) => (
                      <ChapterItem
                        key={`chapter-${index}`}
                        chapter={chapter}
                        chapterIndex={index}
                        onDelete={() => removeChapter(index)}
                      />
                    ))}
                  </div>
                </SortableContext>

                {/* Enhanced Drag Overlay with Portal */}
                {typeof window !== 'undefined' &&
                  createPortal(
                    <DragOverlay
                      dropAnimation={{
                        duration: 300,
                        easing: 'cubic-bezier(0.18, 0.67, 0.6, 1.22)',
                      }}
                      style={
                        {
                          '--dnd-kit-transform': 'var(--translate)',
                        } as React.CSSProperties
                      }
                    >
                      {renderDragOverlay()}
                    </DragOverlay>,
                    document.body
                  )}
              </DndContext>
            </div>

            {/* Empty State */}
            {chapterFields.length === 0 ? (
              <div className="py-12 text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-background/30 backdrop-blur-sm">
                  <BookOpen size={32} className="text-muted-foreground" />
                </div>
                <h3 className="mb-2 font-semibold text-foreground text-lg">
                  No chapters yet
                </h3>
                <p className="mb-6 text-muted-foreground">
                  Start building your course by adding your first chapter.
                </p>
                <Button
                  type="button"
                  onClick={addChapter}
                  className="rounded-xl"
                >
                  <Plus size={16} className="mr-2" />
                  Add First Chapter
                </Button>
              </div>
            ) : (
              /* Add Chapter Button at Bottom */
              <Button
                type="button"
                variant="outline"
                onClick={addChapter}
                className="w-full rounded-xl border-2 border-dashed bg-background/30 backdrop-blur-sm transition-all duration-200 hover:border-primary hover:bg-background/50"
              >
                <Plus size={20} className="mr-2" />
                Add Another Chapter
              </Button>
            )}
          </div>
        </FormSection>

        {/* Lesson Publishing Manager for Published Courses */}
        <div className="mt-8">
          <LessonPublishingManager
            courseId={courseId}
            courseStatus={courseData?.status || PublishStatus.DRAFT}
            lessons={allLessons}
          />
        </div>
      </div>

      {/* Sidebar */}
      <div className="space-y-6 lg:col-span-1">
        <div className="sticky top-20">
          <ContentTypeSidebar />
          <div className="mt-6">
            <CourseOutlinePreview chapters={chapters} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default CurriculumStep;
