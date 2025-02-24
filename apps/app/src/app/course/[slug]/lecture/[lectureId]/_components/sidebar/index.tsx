'use client';

import { useCourse } from '@/hooks/courses';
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
  const { data, isLoading, error } = useCourse(slug);
  const { openSections, setOpenSections, setCourseSections } =
    useLectureStore();

  useEffect(() => {
    if (data?.course?.sections) {
      setCourseSections(data.course.sections);
      const completed = data.course.sections
        .flatMap((s) => s.contents)
        .filter((c) => c.isCompleted)
        .map((c) => c.id);
      useLectureStore.setState({ completedLectures: completed });
    }
  }, [data, setCourseSections]);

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
    if (!data?.course) return '';
    for (const section of data.course.sections) {
      if (section.contents.some((content) => content.id === activeLectureId)) {
        return section.id;
      }
    }
    return '';
  }, [data, activeLectureId]);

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

  if (!data?.course) {
    return (
      <div className="p-4 text-center">
        <p className="text-muted-foreground">Failed to load course content</p>
      </div>
    );
  }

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
        {data.course.sections.map((section) => (
          <AccordionItem key={section.id} value={section.id}>
            <AccordionTrigger className="px-4 py-2 transition-colors duration-200 hover:no-underline">
              <div className="flex flex-col items-start">
                <span className="font-semibold text-sm">{section.title}</span>
                <span className="text-muted-foreground text-xs">
                  {section.contents.length} lectures &middot;{' '}
                  {formatDuration(getSectionTotalDuration(section.contents))}
                </span>
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-1 p-2">
                {section.contents.map((content) => (
                  <LectureItem
                    key={content.id}
                    content={content}
                    active={isLectureActive(content.id)}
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
