import { formatDuration } from '@/lib/utils';
import { Button } from '@learnify/design-system/components/ui/button';
import type { TCourse } from '@learnify/types';
import { CheckCircle2, FileText, PlayCircle } from 'lucide-react';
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

    const completedIcon = content?.isCompleted ? (
      <CheckCircle2 className="h-4 w-4 text-green-500" aria-hidden="true" />
    ) : null;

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
          {completedIcon}
        </div>
      </Button>
    );
  }
);
