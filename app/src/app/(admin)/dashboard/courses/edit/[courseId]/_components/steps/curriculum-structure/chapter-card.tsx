'use client';

import { Button } from '@/components/ui/button';
import type { Chapter, Lesson } from '@/hooks/course-form/schema';
import { cn } from '@/lib/utils';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { useSortable } from '@dnd-kit/sortable';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Edit2,
  GripVertical,
  Plus,
  Trash2,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import type React from 'react';
import { createPortal } from 'react-dom';
import AddLessonForm, { type AddLessonFormValues } from './add-lesson-form';
import LessonItemContainer from './lesson-item-container';

// Top-level regex constants for performance
const HOUR_PATTERN = /(\d+)h/;
const MINUTE_PATTERN = /(\d+)m/;

interface ChapterCardProps {
  chapter: Chapter;
  chapterIndex: number;
  isExpanded: boolean;
  lessons: Lesson[]; // from useFieldArray
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onAddLesson: (lessonData: Partial<Lesson>) => void;
  onUpdateLesson: (lessonIndex: number, updates: Partial<Lesson>) => void;
  onDeleteLesson: (lessonIndex: number) => void;
  onMoveLesson: (chapterIndex: number, from: number, to: number) => void;
}

const ChapterCard: React.FC<ChapterCardProps> = ({
  chapter,
  chapterIndex,
  isExpanded,
  lessons,
  onToggle,
  onEdit,
  onDelete,
  onAddLesson,
  onUpdateLesson,
  onDeleteLesson,
  onMoveLesson,
}) => {
  const [isAddingLesson, setIsAddingLesson] = useState(false);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [draggedLesson, setDraggedLesson] = useState<Lesson | null>(null);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: `chapter-${chapterIndex}` });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  // Separate sensors for lesson DND
  const lessonSensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 200,
        tolerance: 5,
      },
    })
  );

  // Generate lesson IDs for this chapter
  const lessonIds = useMemo(() => {
    return lessons.map((_, index) => `lesson-${chapterIndex}-${index}`);
  }, [lessons, chapterIndex]);

  const handleLessonDragStart = useCallback(
    (event: DragStartEvent) => {
      const { active } = event;
      setActiveLessonId(active.id as string);

      const activeIdStr = active.id.toString();
      if (activeIdStr.startsWith('lesson-')) {
        const [, , lessonIndex] = activeIdStr.split('-').map(Number);
        const lesson = lessons[lessonIndex];
        if (lesson) {
          setDraggedLesson(lesson);
        }
      }
    },
    [lessons]
  );

  const handleLessonDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;

      setActiveLessonId(null);
      setDraggedLesson(null);

      if (!over || active.id === over.id) {
        return;
      }

      const activeIdStr = active.id.toString();
      const overIdStr = over.id.toString();

      // Handle lesson reordering within the same chapter
      if (
        activeIdStr.startsWith('lesson-') &&
        overIdStr.startsWith('lesson-')
      ) {
        const [, , sourceLessonIdx] = activeIdStr.split('-').map(Number);
        const [, , targetLessonIdx] = overIdStr.split('-').map(Number);

        if (sourceLessonIdx !== targetLessonIdx) {
          onMoveLesson(chapterIndex, sourceLessonIdx, targetLessonIdx);
        }
      }
    },
    [chapterIndex, onMoveLesson]
  );

  const handleAddLesson = (data: AddLessonFormValues) => {
    onAddLesson(data);
    setIsAddingLesson(false);
  };

  const getTotalDuration = () => {
    return lessons.reduce((total, lesson) => {
      if (lesson.duration) {
        // Parse formatted duration strings like "5m", "1h 30m", "1h", etc.
        const durationStr = lesson.duration.trim();
        let totalSeconds = 0;

        // Match hours and minutes patterns
        const hourMatch = durationStr.match(HOUR_PATTERN);
        const minuteMatch = durationStr.match(MINUTE_PATTERN);

        if (hourMatch) {
          totalSeconds += Number.parseInt(hourMatch[1]) * 3600;
        }

        if (minuteMatch) {
          totalSeconds += Number.parseInt(minuteMatch[1]) * 60;
        }

        return total + totalSeconds;
      }
      return total + 300; // Default 5 minutes per lesson
    }, 0);
  };

  const formatDuration = (totalSeconds: number) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const renderLessonDragOverlay = () => {
    if (!activeLessonId || !draggedLesson) return null;

    return (
      <div
        className="rounded-xl border-2 border-primary bg-background/95 p-3 shadow-2xl backdrop-blur-sm"
        data-overlay="true"
        style={{
          width: '350px',
          maxWidth: '90vw',
        }}
      >
        <div className="flex items-center space-x-2">
          <div className="h-3 w-3 rounded-full bg-primary" />
          <span className="font-medium text-foreground">
            {draggedLesson.title}
          </span>
        </div>
        {draggedLesson.description && (
          <p className="mt-1 text-muted-foreground text-sm">
            {draggedLesson.description}
          </p>
        )}
      </div>
    );
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-dnd-sortable-item="chapter"
      className={cn(
        'rounded-xl border-2 bg-card/50 backdrop-blur-sm transition-all duration-200',
        isDragging ? 'shadow-lg' : 'hover:border-primary/50'
      )}
    >
      {/* Chapter Header */}
      <div className="border-border/50 border-b p-4">
        <div className="flex items-start justify-between">
          <div className="flex flex-1 items-start space-x-3">
            {/* Drag Handle */}
            <button
              type="button"
              {...attributes}
              {...listeners}
              className="mt-1 cursor-grab rounded p-1 transition-colors duration-200 hover:bg-background/50 active:cursor-grabbing"
            >
              <GripVertical size={16} className="text-muted-foreground" />
            </button>

            {/* Chapter Content */}
            <div className="min-w-0 flex-1">
              <div>
                <div className="mb-1 flex items-center space-x-2">
                  <h3 className="font-semibold text-foreground text-lg">
                    {chapter.title}
                  </h3>
                  <span className="rounded bg-background/50 px-2 py-1 text-muted-foreground text-xs backdrop-blur-sm">
                    Chapter {chapterIndex + 1}
                  </span>
                </div>
                <p className="text-muted-foreground text-sm">
                  {chapter.description}
                </p>
                <div className="mt-2 flex items-center space-x-4 text-muted-foreground text-xs">
                  <span>{lessons.length} lessons</span>
                  {lessons.length > 0 && (
                    <span>{formatDuration(getTotalDuration())} total</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Chapter Actions */}
          <div className="ml-4 flex items-center space-x-1">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={onToggle}
              className="h-8 w-8 rounded-xl p-0 transition-all duration-200 hover:bg-background/50"
              title={isExpanded ? 'Collapse chapter' : 'Expand chapter'}
            >
              {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={onEdit}
              className="h-8 w-8 rounded-xl p-0 transition-all duration-200 hover:bg-background/50"
              title="Edit chapter"
            >
              <Edit2 size={14} />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={onDelete}
              className="h-8 w-8 rounded-xl p-0 text-destructive transition-all duration-200 hover:bg-destructive/10 hover:text-destructive"
              title="Delete chapter"
            >
              <Trash2 size={14} />
            </Button>
          </div>
        </div>
      </div>

      {/* Chapter Content - Lessons */}
      {isExpanded && (
        <div className="p-4">
          {/* Lessons List with separate DND context */}
          {lessons.length > 0 && (
            <div className="mb-4">
              <div
                data-dnd-context={`lessons-chapter-${chapterIndex}`}
                className={activeLessonId ? 'dnd-active' : ''}
              >
                <DndContext
                  sensors={lessonSensors}
                  collisionDetection={closestCenter}
                  onDragStart={handleLessonDragStart}
                  onDragEnd={handleLessonDragEnd}
                >
                  <SortableContext
                    items={lessonIds}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="space-y-2">
                      {lessons.map((lesson, index) => (
                        <LessonItemContainer
                          key={lesson.id || `lesson-${chapterIndex}-${index}`}
                          lesson={lesson}
                          lessonIndex={index}
                          chapterIndex={chapterIndex}
                          onUpdate={onUpdateLesson}
                          onDelete={onDeleteLesson}
                        />
                      ))}
                    </div>
                  </SortableContext>

                  {/* Lesson Drag Overlay with Portal */}
                  {typeof window !== 'undefined' &&
                    createPortal(
                      <DragOverlay
                        dropAnimation={{
                          duration: 200,
                          easing: 'cubic-bezier(0.18, 0.67, 0.6, 1.22)',
                        }}
                        style={
                          {
                            '--dnd-kit-transform': 'var(--translate)',
                          } as React.CSSProperties
                        }
                      >
                        {renderLessonDragOverlay()}
                      </DragOverlay>,
                      document.body
                    )}
                </DndContext>
              </div>
            </div>
          )}

          {/* Add Lesson Form */}
          {isAddingLesson && (
            <div className="mb-4">
              <AddLessonForm
                onAdd={handleAddLesson}
                onCancel={() => setIsAddingLesson(false)}
              />
            </div>
          )}

          {/* Add Lesson Button */}
          {!isAddingLesson && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsAddingLesson(true)}
              className="w-full rounded-xl border-2 border-dashed bg-background/30 backdrop-blur-sm transition-all duration-200 hover:border-primary hover:bg-background/50"
            >
              <Plus size={16} className="mr-2" />
              Add Lesson
            </Button>
          )}

          {/* Empty State */}
          {lessons.length === 0 && !isAddingLesson && (
            <div className="py-6 text-center">
              <BookOpen
                size={24}
                className="mx-auto mb-2 text-muted-foreground"
              />
              <p className="text-muted-foreground text-sm">
                No lessons in this chapter yet
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ChapterCard;
