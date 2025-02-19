'use client';

import { DropDown } from '@/components/global/drop-down';
import { formatDuration } from '@/lib/utils';
import { useLectureStore } from '@/store/lecture';
import { Button } from '@learnify/design-system/components/ui/button';
import { Checkbox } from '@learnify/design-system/components/ui/checkbox';
import type { TCourse } from '@learnify/types';
import { Download, FileText, PlayCircle } from 'lucide-react';
import { memo } from 'react';

interface LectureItemProps {
  content: TCourse['sections'][number]['contents'][number];
  active: boolean;
  onLectureChange: (lectureId: string) => void;
  onToggleCompleted?: (lectureId: string, completed: boolean) => void;
}

export const LectureItem = memo(
  ({ content, active, onLectureChange }: LectureItemProps) => {
    const leftIcon =
      content.type === 'VIDEO' ? (
        <PlayCircle
          className={`h-4 w-4 ${
            active ? 'text-purple-400' : 'text-muted-foreground'
          }`}
          aria-hidden="true"
        />
      ) : (
        <FileText
          className={`h-4 w-4 ${
            active ? 'text-purple-400' : 'text-muted-foreground'
          }`}
          aria-hidden="true"
        />
      );

    const { toggleLectureCompleted, completedLectures } = useLectureStore();

    const downloadIcon = content.resources && content.resources.length > 0 && (
      <DropDown
        title="Download Resources"
        trigger={
          <Button
            asChild
            variant="ghost"
            className="p-1"
            onClick={(e) => e.stopPropagation()}
          >
            <span>
              <Download className="h-4 w-4 text-muted-foreground" />
            </span>
          </Button>
        }
      >
        <ul className="flex flex-col space-y-1">
          {content.resources.map((resource, index) => (
            <li key={index}>
              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-400 text-sm hover:underline"
                onClick={(e) => e.stopPropagation()}
              >
                {resource.title}
              </a>
            </li>
          ))}
        </ul>
      </DropDown>
    );

    const handleToggle = () => {
      toggleLectureCompleted(content.id);
    };

    return (
      <Button
        variant={active ? 'secondary' : 'ghost'}
        className="w-full p-2 text-left"
        onClick={() => onLectureChange(content.id)}
        aria-current={active ? 'true' : 'false'}
        asChild
      >
        <div className="flex w-full items-center justify-between">
          <div className="flex items-center gap-2">
            {leftIcon}
            <div className="flex flex-col items-start">
              <span className="text-sm">{content.title}</span>
              {content.duration && (
                <span className="text-muted-foreground text-xs">
                  {formatDuration(content.duration)}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {downloadIcon}
            <Checkbox
              checked={completedLectures.includes(content.id)}
              onCheckedChange={handleToggle}
              onClick={(e) => e.stopPropagation()}
              className="h-4 w-4 cursor-pointer data-[state=checked]:border-purple-500 data-[state=checked]:bg-purple-400 data-[state=checked]:hover:bg-purple-300"
            />
          </div>
        </div>
      </Button>
    );
  }
);
