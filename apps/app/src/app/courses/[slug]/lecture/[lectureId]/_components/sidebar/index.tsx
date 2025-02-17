'use client';

import { useMemo, useCallback } from 'react';
import { useCourse } from '@/hooks/courses';
import { formatDuration, getSectionTotalDuration } from '@/lib/utils';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@learnify/design-system/components/ui/accordion';
import { Button } from '@learnify/design-system/components/ui/button';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { X } from 'lucide-react';
import { LectureItem } from './lecture-item';

interface LectureSidebarProps {
  slug: string;
  activeLectureId: string;
}

export const LectureSidebar = ({
  slug,
  activeLectureId,
}: LectureSidebarProps) => {
  const { data, isLoading } = useCourse(slug);

  const isLectureActive = useCallback(
    (lectureId: string) => lectureId === activeLectureId,
    [activeLectureId]
  );

  const defaultAccordionValues = useMemo(
    () => data?.course?.sections.map((s) => s.id) || [],
    [data]
  );

  if (isLoading) {
    return (
      <div className="space-y-4 p-4">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-[200px] w-full" />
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
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b p-4 pr-2">
        <h2 className="font-semibold text-lg">Course Content</h2>
        <Button variant="ghost" size="sm" className="p-2">
          <X className="h-2 w-2" />
        </Button>
      </div>

      <Accordion
        type="multiple"
        defaultValue={defaultAccordionValues}
        className="flex-1 overflow-y-auto"
      >
        {data.course.sections.map((section) => (
          <AccordionItem key={section.id} value={section.id}>
            <AccordionTrigger className="px-4 py-2 hover:no-underline">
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
                    slug={slug}
                    content={content}
                    active={isLectureActive(content.id)}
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
