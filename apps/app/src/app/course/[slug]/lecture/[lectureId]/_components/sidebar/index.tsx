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

  // Ensure we have chapters when relations are included
  const courseWithRelations = course as CourseWithRelations;
  const chapters = courseWithRelations.chapters ?? [];

  return (
    <div className="flex h-full flex-col border">
      <div className="flex items-center justify-between border-b p-4 pr-2">
        <h2 className="font-semibold text-lg">Course Content</h2>
        {onClose && (
          <Button
            variant="ghost"
            size="sm"
            className="p-2"
            aria-label="Close sidebar"
            onClick={onClose}
          >
            <X className="h-2 w-2" />
          </Button>
        )}
      </div>

      <Accordion
        type="multiple"
        value={openSections}
        onValueChange={(values) => setOpenSections(values)}
        className="flex-1 overflow-y-auto"
      >
        {chapters.map((section) => (
          <AccordionItem key={section.id} value={section.id}>
            <AccordionTrigger className="px-4 py-2 transition-colors duration-200 hover:no-underline">
              <div className="flex flex-col items-start">
                <span className="font-semibold text-sm">{section.title}</span>
                <span className="text-muted-foreground text-xs">
                  {section?.lessons?.length ?? 0} lectures ·{' '}
                  {formatDuration(
                    getSectionTotalDuration(section?.lessons ?? [])
                  )}
                </span>
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-1 p-2">
                {section?.lessons?.map((lesson) => (
                  <LectureItem
                    key={lesson.id}
                    lesson={lesson}
                    active={isLectureActive(lesson.id)}
                    onLectureChange={handleLectureChange}
                  />
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
};
