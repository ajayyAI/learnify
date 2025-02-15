import { formatTime } from '@/lib/utils';
import type { TCourse } from '@learnify/types';
import { FileText, PlayCircle } from 'lucide-react';

export const renderContentDuration = (
  content: TCourse['sections'][number]['contents'][number]
) => {
  if (
    (content.type === 'VIDEO' || content.type === 'DOCUMENT') &&
    typeof content.duration === 'number'
  ) {
    return <span>{formatTime(content.duration)}</span>;
  }
  if (content.type === 'DOCUMENT') {
    return <span>Document</span>;
  }
  return null;
};

interface ContentItemProps {
  content: TCourse['sections'][number]['contents'][number];
}

export const ContentItem = ({ content }: ContentItemProps) => (
  <div
    className="flex items-center justify-between rounded-md"
    key={content.id}
  >
    <div className="flex items-center gap-3">
      {content.type === 'VIDEO' ? (
        <PlayCircle className="h-4 w-4 text-muted-foreground" />
      ) : (
        <FileText className="h-4 w-4 text-muted-foreground" />
      )}
      <span
        className={`text-sm ${
          content.isPreview && content.type === 'VIDEO'
            ? 'cursor-pointer text-purple-400 underline'
            : ''
        }`}
      >
        {content.title}
      </span>
    </div>
    <div className="flex items-center gap-2 text-muted-foreground text-sm">
      {content.isPreview && content.type === 'VIDEO' && (
        <span className="cursor-pointer text-purple-400 text-xs underline">
          Preview
        </span>
      )}
      {renderContentDuration(content)}
    </div>
  </div>
);
