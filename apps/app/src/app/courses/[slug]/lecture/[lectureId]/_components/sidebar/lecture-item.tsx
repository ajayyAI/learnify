'use client';

import { DropDown } from '@/components/global/drop-down';
import { formatDuration } from '@/lib/utils';
import { Button } from '@learnify/design-system/components/ui/button';
import type { TCourse } from '@learnify/types';
import { CheckCircle2, Download, FileText, PlayCircle } from 'lucide-react';
import { memo } from 'react';

interface LectureItemProps {
  content: TCourse['sections'][number]['contents'][number];
  active: boolean;
  onLectureChange: (lectureId: string) => void;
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

    const completedIcon = content?.isCompleted ? (
      <CheckCircle2 className="h-4 w-4 text-green-500" aria-hidden="true" />
    ) : (
      <span className="inline-block h-4 w-4" aria-hidden="true" />
    );

    return (
      <Button
        variant={active ? 'secondary' : 'ghost'}
        className="w-full p-2 text-left"
        onClick={() => onLectureChange(content.id)}
        aria-current={active ? 'true' : 'false'}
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
            {completedIcon}
          </div>
        </div>
      </Button>
    );
  }
);
