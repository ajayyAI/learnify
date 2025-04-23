'use client';

import { useCourseBySlug } from '@/hooks/course';
import { formatDuration, getSectionTotalDuration } from '@/lib/utils';
import { useLectureStore } from '@/store/lecture';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@learnify/design-system/components/ui/accordion';
import { Button } from '@learnify/design-system/components/ui/button';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { cn } from '@learnify/design-system/lib/utils';
import type { CourseWithRelations } from '@learnify/types';
import { X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef } from 'react';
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
  const {
    data: course,
    isLoading,
    error,
  } = useCourseBySlug({ slug, options: { includeRelations: true } });
  const { openSections, setOpenSections, setCourseSections } =
    useLectureStore();

  useEffect(() => {
    const chapters = (course as CourseWithRelations)?.chapters ?? [];
    setCourseSections(chapters);
    const completedIds = chapters.flatMap((chap) =>
      chap.lessons
        .filter((lesson) => lesson.isFreePreview)
        .map((lesson) => lesson.id)
    );
    useLectureStore.setState({ completedLectures: completedIds });
  }, [course, setCourseSections]);

  const isLectureActive = useCallback(
    (lectureId: string) => lectureId === activeLectureId,
    [activeLectureId]
  );

  const handleLectureChange = useCallback(
    (lectureId: string) => {
      onLectureChange(lectureId);
    },
    [onLectureChange]
  );

  const activeSectionId = useMemo(() => {
    if (!course) return '';
    const chapters = (course as CourseWithRelations).chapters ?? [];
    if (!chapters.length) return '';
    for (const section of chapters) {
      if (section.lessons?.some((lesson) => lesson.id === activeLectureId)) {
        return section.id;
      }
    }
    return '';
  }, [course, activeLectureId]);

  const prevActiveLectureId = useRef(activeLectureId);

  useEffect(() => {
    if (prevActiveLectureId.current !== activeLectureId && activeSectionId) {
      if (!openSections.includes(activeSectionId)) {
        setOpenSections([...openSections, activeSectionId]);
      }
      prevActiveLectureId.current = activeLectureId;
    }
  }, [activeLectureId, activeSectionId, openSections, setOpenSections]);

  const chapters = (course as CourseWithRelations)?.chapters ?? [];

  const lessonNumberMap = useMemo(() => {
    const map: Record<string, number> = {};
    let count = 1;
    chapters.forEach((section) => {
      section.lessons?.forEach((lesson) => {
        map[lesson.id] = count++;
      });
    });
    return map;
  }, [chapters]);

  if (error) {
    return (
      <div className="p-4 text-center">
        <p className="text-red-500">
          Error loading course content. Please try again.
        </p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex h-full flex-col border">
        <Skeleton className="h-8 w-full rounded" />
        <Skeleton className="h-[200px] w-full rounded" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="p-4 text-center">
        <p className="text-muted-foreground">Failed to load course content</p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col border">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b px-4 py-3">
        <h2 className="font-semibold text-lg">Course Content</h2>
        {onClose && (
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full p-2 hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
            aria-label="Close sidebar"
            onClick={onClose}
          >
            <X className="h-5 w-5" />
          </Button>
        )}
      </div>

      <Accordion
        type="multiple"
        value={openSections}
        onValueChange={(values) => setOpenSections(values)}
        className="flex-1 overflow-y-auto"
      >
        {chapters.map((section, sectionIdx) => {
          const completedCount =
            section.lessons?.filter((l) =>
              useLectureStore.getState().completedLectures.includes(l.id)
            ).length || 0;
          const totalCount = section.lessons?.length || 0;
          return (
            <AccordionItem
              key={section.id}
              value={section.id}
              className="border-b"
            >
              <AccordionTrigger
                className={cn(
                  'group bg-muted/20 px-4 py-3 font-semibold transition-colors duration-200 hover:no-underline',
                  'bg-muted/50'
                )}
              >
                <div className="flex w-full flex-col items-start">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-semibold text-base text-foreground">
                      Section {sectionIdx + 1}:&nbsp;
                      {section.title}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-muted-foreground text-xs">
                    <span>
                      {completedCount}/{totalCount} completed
                    </span>
                    <span aria-hidden="true">|</span>
                    <span>
                      {formatDuration(
                        getSectionTotalDuration(section?.lessons ?? [])
                      )}
                    </span>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent className="p-0">
                <div>
                  {section?.lessons?.map((lesson) => (
                    <LectureItem
                      key={lesson.id}
                      lesson={lesson}
                      lessonNumber={lessonNumberMap[lesson.id]}
                      active={isLectureActive(lesson.id)}
                      onLectureChange={handleLectureChange}
                    />
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>
    </div>
  );
};
