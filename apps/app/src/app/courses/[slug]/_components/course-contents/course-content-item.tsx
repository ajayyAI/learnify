import { renderContentDuration } from '@/lib/utils';
import { ContentType, type TCourse } from '@learnify/types';
import { FileText, PlayCircle } from 'lucide-react';

interface ContentItemProps {
  content: TCourse['sections'][number]['contents'][number];
}

export const ContentItem = ({ content }: ContentItemProps) => (
  <div
    className="flex items-center justify-between rounded-md"
    key={content.id}
  >
    <div className="flex items-center gap-3">
      {content.type === ContentType.VIDEO ? (
        <PlayCircle className="h-4 w-4 text-muted-foreground" />
      ) : (
        <FileText className="h-4 w-4 text-muted-foreground" />
      )}
      <span
        className={`text-sm ${
          content.isPreview && content.type === ContentType.VIDEO
            ? 'cursor-pointer text-purple-400 underline'
            : ''
        }`}
      >
        {content.title}
      </span>
    </div>
    <div className="flex items-center gap-2 text-muted-foreground text-sm">
      {content.isPreview && content.type === ContentType.VIDEO && (
        <span className="cursor-pointer text-purple-400 text-xs underline">
          Preview
        </span>
      )}
      <span>{renderContentDuration(content)}</span>
    </div>
  </div>
);
