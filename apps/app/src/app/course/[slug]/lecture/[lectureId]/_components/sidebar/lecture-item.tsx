'use client';

import { DropDown } from '@/components/global/drop-down';
import { formatDuration } from '@/lib/utils';
import { useLectureStore } from '@/store/lecture';
import { Button } from '@learnify/design-system/components/ui/button';
import { Checkbox } from '@learnify/design-system/components/ui/checkbox';
import type { ContentType, Resource } from '@learnify/types';
import { Download, FileText, PlayCircle } from 'lucide-react';
import { memo } from 'react';

type Lesson = {
  id: string;
  title: string;
  description?: string | null;
  displayOrder?: number;
  durationSeconds?: number | null;
  contentType: ContentType;
  isFreePreview: boolean;
  resources?: Readonly<Resource>[];
};

interface LectureItemProps {
  lesson: Lesson;
  active: boolean;
  onLectureChange: (lectureId: string) => void;
  onToggleCompleted?: (lectureId: string, completed: boolean) => void;
}

export const LectureItem = memo(
  ({ lesson, active, onLectureChange }: LectureItemProps) => {
    const leftIcon =
      lesson.contentType === 'VIDEO' ? (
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

    const downloadIcon = lesson.resources && lesson.resources.length > 0 && (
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
          {lesson.resources.map((resource, index) => (
            <li key={index}>
              <a
                href={resource.title}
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
      toggleLectureCompleted(lesson.id);
    };

    return (
      <Button
        variant={active ? 'secondary' : 'ghost'}
        className="w-full p-2 text-left"
        onClick={() => onLectureChange(lesson.id)}
        aria-current={active ? 'true' : 'false'}
        asChild
      >
        <div className="flex w-full items-center justify-between">
          <div className="flex items-center gap-2">
            {leftIcon}
            <div className="flex flex-col items-start">
              <span className="text-sm">{lesson.title}</span>
              {lesson.durationSeconds && (
                <span className="text-muted-foreground text-xs">
                  {formatDuration(lesson.durationSeconds)}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {downloadIcon}
            <Checkbox
              checked={completedLectures.includes(lesson.id)}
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
