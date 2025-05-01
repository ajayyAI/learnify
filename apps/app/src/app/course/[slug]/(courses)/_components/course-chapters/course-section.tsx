import { formatDuration, getVideoSectionTotalDuration } from '@/lib/utils';
import {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@learnify/design-system/components/ui/accordion';
import type { CourseChapterWithLessons } from '@learnify/types';
import { ChevronDownIcon } from 'lucide-react';
import { ContentItem } from './course-lesson-item';

interface SectionItemProps {
  chapter: CourseChapterWithLessons;
}

export const SectionItem = ({ chapter }: SectionItemProps) => {
  const lessons = chapter.lessons ?? [];
  const sectionTotalDuration = getVideoSectionTotalDuration(lessons);
  const lessonCount = lessons.length;

  return (
    <AccordionItem key={chapter.id} value={chapter.id}>
      <AccordionTrigger className="group flex items-center rounded-md px-4 py-5 hover:no-underline [&>svg]:hidden">
        <div className="flex items-center">
          <ChevronDownIcon className="mr-2 h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180" />
          <span className="font-bold text-base hover:no-underline">
            {chapter.title}
          </span>
        </div>
        <span className="ml-auto text-muted-foreground/90 text-sm hover:no-underline">
          {lessonCount} {lessonCount === 1 ? 'lecture' : 'lectures'} •{' '}
          {formatDuration(sectionTotalDuration || 0)}
        </span>
      </AccordionTrigger>
      <AccordionContent className="border-t">
        <div className="space-y-2 p-4">
          {lessons.map((lesson) => (
            <ContentItem key={lesson.id} lesson={lesson} />
          ))}
        </div>
      </AccordionContent>
    </AccordionItem>
  );
};
