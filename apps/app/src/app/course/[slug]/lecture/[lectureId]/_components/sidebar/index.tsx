'use client';

import { useCourseWatching } from '@/hooks/course-watching';
import { useLectureUIStore } from '@/store/lecture';
import { formatDuration, getVideoSectionTotalDuration } from '@/utils';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@learnify/design-system/components/ui/accordion';
import { Button } from '@learnify/design-system/components/ui/button';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { cn } from '@learnify/design-system/lib/utils';
import type { CourseStructure } from '@learnify/types/dist/course/watching';
import { X } from 'lucide-react';
import { useRef } from 'react';
import { useCallback, useEffect, useMemo } from 'react';
import { LectureItem } from './lecture-item';

interface LectureSidebarProps {
  slug: string;
  activeLectureId: string;
  onLectureChange: (lectureId: string) => void;
  onClose?: () => void;
}

export const LectureSidebar = ({
  slug,
  activeLectureId,
  onLectureChange,
  onClose,
}: LectureSidebarProps) => {
  // Use the optimized course watching hook
  const { metadata, structure, updateLessonProgress, isLoading, error } =
    useCourseWatching(slug);

  // Find the active chapter ID
  const activeChapterId = useMemo(() => {
    if (!structure?.chapters || !activeLectureId) return null;

    const chapter = structure.chapters.find((chapter) =>
      chapter.lessons.some((lesson) => lesson.id === activeLectureId)
    );

    return chapter?.id || null;
  }, [structure?.chapters, activeLectureId]);

  // Track which sections are open
  const openSections = useLectureUIStore((state) => state.openSections);
  const setOpenSections = useLectureUIStore((state) => state.setOpenSections);

  // Auto-open the active chapter on navigation; preserve manual toggles
  useEffect(() => {
    if (!activeChapterId) return;
    const { openSections: curr, setOpenSections: update } =
      useLectureUIStore.getState();
    if (!curr.includes(activeChapterId)) {
      update([...curr, activeChapterId]);
    }
  }, [activeChapterId]);

  // Handle accordion state changes
  const handleAccordionChange = useCallback(
    (value: string[]) => setOpenSections(value),
    [setOpenSections]
  );

  // Create a stable reference to the structure to avoid dependency issues
  const structureRef = useRef<CourseStructure | null | undefined>(structure);

  // Update the ref when structure changes
  useEffect(() => {
    structureRef.current = structure;
  }, [structure]);

  // Handle lesson completion toggle with optimized dependencies
  const handleToggleCompletion = useCallback(
    (lessonId: string) => {
      if (!updateLessonProgress) return;

      // Use the ref to access the latest structure without creating a dependency
      const currentStructure = structureRef.current;

      // Find the lesson with proper typing
      const lesson = currentStructure?.chapters
        ?.flatMap((c) => c.lessons)
        .find((l) => l.id === lessonId);

      if (!lesson) return;

      // Toggle completion status
      const newCompletionStatus = !(lesson.progress?.isCompleted || false);

      // Force a state update to trigger re-render immediately
      // This creates an optimistic UI update before the API call completes
      setOpenSections([...openSections]);

      // Immediately apply optimistic update to the UI
      // This ensures the checkbox state changes instantly without waiting for the API
      updateLessonProgress(lessonId, {
        isCompleted: newCompletionStatus,
      });
    },
    [updateLessonProgress, openSections, setOpenSections]
  );

  // Handle lecture change
  const handleLectureChange = useCallback(
    (lectureId: string) => {
      onLectureChange(lectureId);
    },
    [onLectureChange]
  );

  // Calculate sequential lesson numbers
  const lessonSequence = useMemo(() => {
    if (!structure?.chapters) return new Map<string, number>();

    const sequenceMap = new Map<string, number>();
    let lessonCounter = 1;

    structure.chapters.forEach((chapter) => {
      chapter.lessons.forEach((lesson) => {
        sequenceMap.set(lesson.id, lessonCounter++);
      });
    });

    return sequenceMap;
  }, [structure?.chapters]);

  // Show loading state
  if (isLoading) {
    return (
      <div className="space-y-3 p-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-32 rounded-lg" />
          <Skeleton className="h-5 w-16 rounded-lg" />
        </div>
        <Skeleton className="h-2 w-full rounded-full" />
        <div className="flex justify-between text-xs">
          <Skeleton className="h-3 w-24 rounded-lg" />
          <Skeleton className="h-3 w-20 rounded-lg" />
          <Skeleton className="h-3 w-16 rounded-lg" />
        </div>
      </div>
    );
  }

  // Show error state
  if (error || !metadata || !structure) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-4">
        <p className="text-center text-muted-foreground text-sm">
          Failed to load course content
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-background">
      <div className="flex items-center justify-between border-white/10 border-b p-4">
        <h3 className="font-semibold">Course Content</h3>
        {onClose && (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-full"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
            <span className="sr-only">Close sidebar</span>
          </Button>
        )}
      </div>

      <div className="sidebar-scrollbar flex-1 overflow-y-auto">
        <Accordion
          type="multiple"
          value={openSections}
          onValueChange={handleAccordionChange}
          className="w-full"
        >
          {structure.chapters.map((chapter, chapterIndex) => (
            <AccordionItem
              key={chapter.id}
              value={chapter.id}
              className={cn(
                'border-white/10 border-b',
                openSections.includes(chapter.id) && 'bg-muted/30'
              )}
            >
              <AccordionTrigger
                className={cn(
                  'px-4 py-3',
                  openSections.includes(chapter.id)
                    ? 'bg-muted/30'
                    : 'bg-muted/50',
                  'hover:bg-muted/30',
                  'hover:no-underline'
                )}
              >
                <div className="flex w-full flex-col items-start">
                  <span className="text-left font-medium text-sm">
                    {chapterIndex + 1}. {chapter.title}
                  </span>
                  <div className="mt-1 flex w-full items-center justify-between text-muted-foreground text-xs">
                    <span>
                      {chapter.lessons.filter((l) => l.progress?.isCompleted)
                        .length || 0}
                      /{chapter.lessons.length} lessons
                    </span>
                    <span>
                      {formatDuration(
                        getVideoSectionTotalDuration(chapter.lessons) || 0
                      )}
                    </span>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-0 pb-0">
                {chapter.lessons.map((lesson) => (
                  <LectureItem
                    key={lesson.id}
                    lesson={lesson}
                    lessonNumber={lessonSequence.get(lesson.id) || 0}
                    isActive={activeLectureId === lesson.id}
                    onClick={() => handleLectureChange(lesson.id)}
                    onToggleCompletion={
                      lesson.isLocked
                        ? undefined
                        : () => handleToggleCompletion(lesson.id)
                    }
                  />
                ))}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>

      <style jsx global>{`
        /* Production-standard scrollbar styling for sidebar */
        .sidebar-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: rgba(255, 255, 255, 0.1) transparent;
        }
        
        .sidebar-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        
        .sidebar-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        
        .sidebar-scrollbar::-webkit-scrollbar-thumb {
          background-color: rgba(255, 255, 255, 0.1);
          border-radius: 4px;
        }
        
        .sidebar-scrollbar::-webkit-scrollbar-thumb:hover {
          background-color: rgba(255, 255, 255, 0.2);
        }
      `}</style>
    </div>
  );
};
