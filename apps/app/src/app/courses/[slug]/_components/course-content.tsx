'use client';

import { useCourse } from '@/hooks/courses';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@learnify/design-system/components/ui/accordion';
import { Button } from '@learnify/design-system/components/ui/button';
import { ChevronDownIcon, FileText, PlayCircle } from 'lucide-react';

const formatDuration = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return hours > 0 ? `${hours}hr ${minutes}min` : `${minutes}min`;
};

const formatTime = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
};

interface CourseContentProps {
  slug: string;
}

const CourseContent = ({ slug }: CourseContentProps) => {
  const { data, isLoading } = useCourse(slug);
  const course = data?.course;

  if (isLoading || !course) return null;

  const totalDuration = formatDuration(course.totalDuration);

  return (
    <div className="w-full">
      <div className="mb-6">
        <h2 className="mb-2 font-bold text-2xl">Course content</h2>
        <span className="mb-4 flex items-center justify-between text-muted-foreground text-sm">
          {course.sections.length} sections • {course.totalLectures} lectures
          &middot;&nbsp;
          {totalDuration} total length
        </span>
      </div>

      <Accordion
        type="multiple"
        className="space-y-1 border-t border-r border-l bg-muted/50"
      >
        {course.sections.map((section) => {
          const sectionTotalDuration = section.contents.reduce(
            (acc, content) => acc + content.duration,
            0
          );
          return (
            <AccordionItem key={section.id} value={section.id}>
              <AccordionTrigger className="group flex items-center rounded-md px-4 py-5 hover:no-underline [&>svg]:hidden">
                <div className="flex items-center">
                  <ChevronDownIcon className="mr-2 h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180" />
                  <span className="font-bold text-sm hover:no-underline">
                    {section.title}
                  </span>
                </div>
                <span className="ml-auto text-muted-foreground/90 text-sm hover:no-underline">
                  {section.contents.length} lectures &middot;&nbsp;
                  {formatDuration(sectionTotalDuration)}
                </span>
              </AccordionTrigger>
              <AccordionContent className="border-t">
                <div className="space-y-2 p-4">
                  {section.contents.map((content) => (
                    <div
                      key={content.id}
                      className="flex items-center justify-between rounded-md"
                    >
                      <div className="flex items-center gap-3">
                        {content.type === 'VIDEO' ? (
                          <PlayCircle className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <FileText className="h-4 w-4 text-muted-foreground" />
                        )}
                        <span
                          className={`text-sm ${
                            content.isPreview
                              ? 'cursor-pointer text-purple-400 underline'
                              : ''
                          }`}
                        >
                          {content.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground text-sm">
                        {content.isPreview && (
                          <span className="cursor-pointer text-purple-400 text-xs underline">
                            Preview
                          </span>
                        )}
                        <span>{formatTime(content.duration)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>

      {course.sections.length > 10 && (
        <Button className="mt-4 w-full rounded-md border border-primary py-3 text-primary hover:bg-primary/5">
          {course.sections.length - 10} more sections
        </Button>
      )}
    </div>
  );
};

export default CourseContent;
