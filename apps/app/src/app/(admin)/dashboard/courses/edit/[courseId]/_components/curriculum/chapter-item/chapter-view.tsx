import { DeleteConfirmationDialog } from '@/components/global/delete-dialog';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  ChevronDown,
  ChevronUp,
  FileText,
  GripVertical,
  Pencil,
  Trash2,
} from 'lucide-react';
import { memo } from 'react';
import type { Chapter } from '../types';

interface ChapterViewProps {
  chapter: Chapter;
  chapterIndex: number;
  onEdit: () => void;
  onDelete: () => void;
  isExpanded: boolean;
  onToggleExpand: () => void;
}

export const ChapterView = memo(function ChapterView({
  chapter,
  chapterIndex,
  onEdit,
  onDelete,
  isExpanded,
  onToggleExpand,
}: ChapterViewProps) {
  return (
    <div className="relative flex items-center justify-between border-b bg-muted p-4">
      <div className="flex items-center gap-2">
        <div className="flex cursor-move items-center">
          <GripVertical size={16} className="text-muted-foreground" />
        </div>
        <FileText size={16} className="text-muted-foreground" />
        <span className="font-medium text-sm">{`Chapter ${chapterIndex + 1}: `}</span>
        <span className="text-sm">{chapter.title}</span>
      </div>
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={onEdit}
        >
          <Pencil className="h-3 w-3 text-muted-foreground" />
          <span className="sr-only">Edit chapter</span>
        </Button>
        <DeleteConfirmationDialog
          title="Delete Chapter"
          description="Are you sure you want to delete this chapter? This action cannot be undone and will remove all lessons within this chapter."
          onConfirm={onDelete}
          trigger={
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 text-destructive hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
              <span className="sr-only">Delete chapter</span>
            </Button>
          }
        />
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={onToggleExpand}
        >
          {isExpanded ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          )}
          <span className="sr-only">
            {isExpanded ? 'Collapse chapter' : 'Expand chapter'}
          </span>
        </Button>
      </div>
    </div>
  );
});
