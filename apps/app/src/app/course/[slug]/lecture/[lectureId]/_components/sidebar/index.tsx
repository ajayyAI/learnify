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
import type { LessonSummary } from '@learnify/types/dist/course/watching';
import { X } from 'lucide-react';
import { memo, useCallback, useEffect, useMemo } from 'react';
import { ScrollbarStyles } from '../scrollbar-styles';
import { LectureItem } from './lecture-item';

interface LectureSidebarProps {
  slug: string;
  activeLectureId: string;
  onLectureChange: (lectureId: string) => void;
  onClose?: () => void;
}

// Loading skeleton component for better code organization
const SidebarLoadingSkeleton = memo(function SidebarLoadingSkeleton() {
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
});

// Error state component for better code organization
const SidebarErrorState = memo(function SidebarErrorState() {
  return (
    <div className="flex h-full flex-col items-center justify-center p-4">
      <p className="text-center text-muted-foreground text-sm">
        Failed to load course content
      </p>
    </div>
  );
});

// Header component for better code organization
const SidebarHeader = memo(function SidebarHeader({
  onClose,
}: { onClose?: () => void }) {
  return (
    <div className="flex items-center justify-between border-white/10 border-b p-4">
      <h3 className="font-semibold">Course Content</h3>
      {onClose && (
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-full"
          onClick={onClose}
        >
          <X className="flex h-4 w-4 sm:hidden" />
          <span className="sr-only">Close sidebar</span>
        </Button>
      )}
    </div>
  );
});

// Chapter header component for better code organization
const ChapterHeader = memo(function ChapterHeader({
  chapterIndex,
  title,
  totalLessons,
  totalDuration,
}: {
  chapterIndex: number;
  title: string;
  totalLessons: number;
  totalDuration: number;
}) {
  return (
    <div className="flex w-full flex-col items-start">
      <span className="text-left font-medium text-sm">
        {chapterIndex + 1}. {title}
      </span>
      <div className="mt-1 flex w-full items-center justify-between text-muted-foreground text-xs">
        <span>
          {totalLessons} {totalLessons === 1 ? 'lesson' : 'lessons'}
        </span>
        {totalDuration > 0 && <span>{formatDuration(totalDuration)}</span>}
      </div>
    </div>
  );
});

// Define the chapter type for proper typing
interface ChapterWithLessons {
  id: string;
  title: string;
  lessons: LessonSummary[];
}

// Chapter component for better code organization and performance
const Chapter = memo(function Chapter({
  chapter,
  chapterIndex,
  isOpen,
  activeLectureId,
  lessonSequence,
  onLectureChange,
}: {
  chapter: ChapterWithLessons;
  chapterIndex: number;
  isOpen: boolean;
  activeLectureId: string;
  lessonSequence: Map<string, number>;
  onLectureChange: (lectureId: string) => void;
}) {
  // Memoize class names for better performance
  const itemClassNames = useMemo(() => {
    return cn('border-white/10 border-b', isOpen && 'bg-muted/30');
  }, [isOpen]);

  // Memoize trigger class names for better performance
  const triggerClassNames = useMemo(() => {
    return cn(
      'px-4 py-3',
      isOpen ? 'bg-muted/30' : 'bg-muted/50',
      'hover:bg-muted/30',
      'hover:no-underline'
    );
  }, [isOpen]);

  // Memoize total duration for better performance
  const totalDuration = useMemo(() => {
    return getVideoSectionTotalDuration(chapter.lessons) || 0;
  }, [chapter.lessons]);

  // Create a stable reference to the lecture change handler with minimal dependencies
  const handleLectureChange = useCallback(
    (lectureId: string) => {
      onLectureChange(lectureId);
    },
    [onLectureChange]
  );

  return (
    <AccordionItem
      key={chapter.id}
      value={chapter.id}
      className={itemClassNames}
    >
      <AccordionTrigger className={triggerClassNames}>
        <ChapterHeader
          chapterIndex={chapterIndex}
          title={chapter.title}
          totalLessons={chapter.lessons.length}
          totalDuration={totalDuration}
        />
      </AccordionTrigger>
      <AccordionContent className="pt-0 pb-0">
        {chapter.lessons.map((lesson) => (
          <LectureItem
            key={lesson.id}
            lesson={lesson}
            lessonNumber={lessonSequence.get(lesson.id) || 0}
            isActive={lesson.id === activeLectureId}
            onClick={() => handleLectureChange(lesson.id)}
          />
        ))}
      </AccordionContent>
    </AccordionItem>
  );
});

// Using the unified ScrollbarStyles component instead of a sidebar-specific one

// Main lecture sidebar component
export const LectureSidebar = memo(function LectureSidebar({
  slug,
  activeLectureId,
  onLectureChange,
  onClose,
}: LectureSidebarProps) {
  // Use the optimized course watching hook with transformed structure
  const { transformedStructure, isLoading, error } = useCourseWatching(slug);

  // Find the active chapter ID using the lessonMap from transformedStructure
  const activeChapterId = useMemo(() => {
    if (!transformedStructure?.lessonMap || !activeLectureId) return null;
    return (
      transformedStructure.lessonMap.get(activeLectureId)?.chapterId || null
    );
  }, [transformedStructure?.lessonMap, activeLectureId]);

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

  // Calculate sequential lesson numbers using the flattenedLessons
  const lessonSequence = useMemo(() => {
    if (!transformedStructure?.flattenedLessons)
      return new Map<string, number>();

    const sequenceMap = new Map<string, number>();
    transformedStructure.flattenedLessons.forEach((lesson, index) => {
      sequenceMap.set(lesson.id, index + 1);
    });

    return sequenceMap;
  }, [transformedStructure?.flattenedLessons]);

  // Show loading state
  if (isLoading) {
    return <SidebarLoadingSkeleton />;
  }

  // Show error state
  if (error || !transformedStructure) {
    return <SidebarErrorState />;
  }

  return (
    <div className="flex h-full flex-col bg-background">
      <SidebarHeader onClose={onClose} />

      <div className="sidebar-scrollbar flex-1 overflow-y-auto">
        <Accordion
          type="multiple"
          value={openSections}
          onValueChange={handleAccordionChange}
          className="w-full"
        >
          {transformedStructure.chapters.map((chapter, chapterIndex) => (
            <Chapter
              key={chapter.id}
              chapter={chapter}
              chapterIndex={chapterIndex}
              isOpen={openSections.includes(chapter.id)}
              activeLectureId={activeLectureId}
              lessonSequence={lessonSequence}
              onLectureChange={onLectureChange}
            />
          ))}
        </Accordion>
      </div>
      <ScrollbarStyles variant="dark" width={8} />
    </div>
  );
});
