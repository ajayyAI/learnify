import { formatDuration } from '@/lib/utils';
import {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@learnify/design-system/components/ui/accordion';
import type { TCourse } from '@learnify/types';
import { ChevronDownIcon } from 'lucide-react';
import { ContentItem } from './course-content-item';

export const getSectionTotalDuration = (
  contents: TCourse['sections'][number]['contents']
): number =>
  contents.reduce((acc, content) => {
    if (
      (content.type === 'VIDEO' || content.type === 'DOCUMENT') &&
      typeof content.duration === 'number'
    ) {
      return acc + content.duration;
    }
    return acc;
  }, 0);

interface SectionItemProps {
  section: TCourse['sections'][number];
}

export const SectionItem = ({ section }: SectionItemProps) => {
  const sectionTotalDuration = getSectionTotalDuration(section.contents);
  const videoCount = section.contents.filter(
    (content) => content.type === 'VIDEO'
  ).length;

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
          {videoCount} lectures &middot;&nbsp;
          {formatDuration(sectionTotalDuration)}
        </span>
      </AccordionTrigger>
      <AccordionContent className="border-t">
        <div className="space-y-2 p-4">
          {section.contents.map((content) => (
            <ContentItem key={content.id} content={content} />
          ))}
        </div>
      </AccordionContent>
    </AccordionItem>
  );
};
