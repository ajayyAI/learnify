'use client';

import { useCourseWatching } from '@/hooks/course-watching';
import { formatDuration, getSectionTotalDuration } from '@/lib/utils';
import { useLectureStore } from '@/store/lecture';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@learnify/design-system/components/ui/accordion';
import { Button } from '@learnify/design-system/components/ui/button';
import { Progress } from '@learnify/design-system/components/ui/progress';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { cn } from '@learnify/design-system/lib/utils';
import { BookOpen, CheckCircle2, Clock, X } from 'lucide-react';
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
  const {
    metadata,
    structure,
    progress,
    updateLessonProgress,
    isLoading,
    error,
  } = useCourseWatching(slug);

  // Find the active chapter ID
  const activeChapterId = useMemo(() => {
    if (!structure?.chapters || !activeLectureId) return null;

    const chapter = structure.chapters.find((chapter) =>
      chapter.lessons.some((lesson) => lesson.id === activeLectureId)
    );

    return chapter?.id || null;
  }, [structure?.chapters, activeLectureId]);

  // Track which sections are open
  const openSections = useLectureStore((state) => state.openSections);
  const setOpenSections = useLectureStore((state) => state.setOpenSections);

  // Ensure active chapter is always in open sections
  useEffect(() => {
    if (activeChapterId && !openSections.includes(activeChapterId)) {
      setOpenSections([...openSections, activeChapterId]);
    }
  }, [activeChapterId, openSections, setOpenSections]);

  // Calculate total course duration and completion stats
  const { totalDuration, totalLessons, completedLessons } = useMemo(() => {
    if (!structure?.chapters) {
      return { totalDuration: 0, totalLessons: 0, completedLessons: 0 };
    }

    const total = structure.chapters.reduce(
      (acc, chapter) => {
        const chapterDuration = getSectionTotalDuration(chapter.lessons);
        const chapterLessons = chapter.lessons.length;
        const chapterCompletedLessons = chapter.lessons.filter(
          (lesson) => lesson.progress?.isCompleted
        ).length;

        return {
          totalDuration: acc.totalDuration + chapterDuration,
          totalLessons: acc.totalLessons + chapterLessons,
          completedLessons: acc.completedLessons + chapterCompletedLessons,
        };
      },
      { totalDuration: 0, totalLessons: 0, completedLessons: 0 }
    );

    return total;
  }, [structure?.chapters]);

  // Calculate progress percentage
  const progressPercentage = useMemo(() => {
    if (totalLessons === 0) return 0;
    return Math.round((completedLessons / totalLessons) * 100);
  }, [completedLessons, totalLessons]);

  // Handle accordion state changes
  const handleAccordionChange = useCallback(
    (value: string[]) => {
      // Ensure active chapter is always open
      if (activeChapterId && !value.includes(activeChapterId)) {
        setOpenSections([...value, activeChapterId]);
      } else {
        setOpenSections(value);
      }
    },
    [activeChapterId, setOpenSections]
  );

  // Handle lesson completion toggle
  const handleToggleCompletion = useCallback(
    (lessonId: string) => {
      if (!updateLessonProgress) return;

      // Find the lesson
      const lesson = structure?.chapters
        ?.flatMap((c) => c.lessons)
        .find((l) => l.id === lessonId);
      if (!lesson) return;

      // Toggle completion status
      const newCompletionStatus = !(lesson.progress?.isCompleted || false);

      // Update progress
      updateLessonProgress(lessonId, {
        isCompleted: newCompletionStatus,
      });
    },
    [structure?.chapters, updateLessonProgress]
  );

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
    <div className="flex h-full flex-col">
      <div className="border-b p-4">
        <div className="flex items-center justify-between">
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

        <Progress
          value={progress?.progressPercentage || progressPercentage}
          className="mt-2 h-2"
        />

        <div className="mt-2 flex justify-between text-muted-foreground text-xs">
          <div className="flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3" />
            <span>
              {progress?.completedLessons || completedLessons}/
              {progress?.totalLessons || totalLessons} lessons
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            <span>{formatDuration(totalDuration)}</span>
          </div>
          <div className="flex items-center gap-1">
            <BookOpen className="h-3 w-3" />
            <span>{structure.chapters.length} sections</span>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <Accordion
          type="multiple"
          value={openSections}
          onValueChange={handleAccordionChange}
          className="w-full"
        >
          {structure.chapters.map((chapter) => (
            <AccordionItem
              key={chapter.id}
              value={chapter.id}
              className={cn(
                'border-0',
                openSections.includes(chapter.id) && 'bg-muted/20'
              )}
            >
              <AccordionTrigger className="px-4 py-3 hover:no-underline">
                <div className="flex w-full flex-col items-start">
                  <span className="text-left font-medium text-sm">
                    {chapter.title}
                  </span>
                  <div className="mt-1 flex w-full flex-col">
                    <div className="flex items-center justify-between text-muted-foreground text-xs">
                      <span>
                        {chapter.lessons.filter((l) => l.progress?.isCompleted)
                          .length || 0}
                        /{chapter.lessons.length} lessons
                      </span>
                      <span>
                        {formatDuration(
                          getSectionTotalDuration(chapter.lessons)
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-0 pb-0">
                {chapter.lessons.map((lesson, index) => (
                  <LectureItem
                    key={lesson.id}
                    lesson={lesson}
                    lessonNumber={index + 1}
                    isActive={activeLectureId === lesson.id}
                    onClick={() => onLectureChange(lesson.id)}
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
    </div>
  );
};
