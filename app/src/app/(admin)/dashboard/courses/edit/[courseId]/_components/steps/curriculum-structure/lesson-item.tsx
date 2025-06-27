'use client';

import { Button } from '@/components/ui/button';
import type { Lesson } from '@/hooks/course-form/schema';
import { cn } from '@/lib/utils';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  CheckSquare,
  Edit2,
  Eye,
  FileText,
  GripVertical,
  HelpCircle,
  Play,
  Trash2,
} from 'lucide-react';

interface LessonItemProps {
  lesson: Lesson;
  lessonIndex: number;
  chapterIndex: number;
  onEdit: () => void;
  onDelete: () => void;
}

const getContentTypeIcon = (type: string) => {
  switch (type) {
    case 'VIDEO':
      return Play;
    case 'DOCUMENT':
      return FileText;
    case 'QUIZ':
      return HelpCircle;
    case 'ASSIGNMENT':
      return CheckSquare;
    default:
      return FileText;
  }
};

const getContentTypeBadge = (type: string) => {
  switch (type) {
    case 'VIDEO':
      return 'Video';
    case 'DOCUMENT':
      return 'Document';
    case 'QUIZ':
      return 'Quiz';
    case 'ASSIGNMENT':
      return 'Assignment';
    default:
      return 'Content';
  }
};

const getContentTypeColor = (type: string) => {
  switch (type) {
    case 'VIDEO':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300';
    case 'DOCUMENT':
      return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300';
    case 'QUIZ':
      return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300';
    case 'ASSIGNMENT':
      return 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300';
    default:
      return 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-300';
  }
};

const LessonItem: React.FC<LessonItemProps> = ({
  lesson,
  lessonIndex,
  chapterIndex,
  onEdit,
  onDelete,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: `lesson-${chapterIndex}-${lessonIndex}` });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.8 : 1,
  };

  const ContentIcon = getContentTypeIcon(lesson.contentType);

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-dnd-sortable-item="lesson"
      className={cn(
        'rounded-xl border-2 bg-background/50 p-3 backdrop-blur-sm transition-all duration-200',
        isDragging
          ? 'rotate-2 scale-105 border-primary shadow-2xl'
          : 'hover:border-primary/50 hover:shadow-md'
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex flex-1 items-start space-x-3">
          {/* Drag Handle */}
          <button
            type="button"
            {...attributes}
            {...listeners}
            className={cn(
              'mt-1 cursor-grab rounded p-1 transition-all duration-200 hover:bg-background/50 active:cursor-grabbing',
              isDragging && 'cursor-grabbing'
            )}
          >
            <GripVertical size={14} className="text-muted-foreground" />
          </button>

          {/* Lesson Content */}
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center space-x-2">
              <ContentIcon
                size={14}
                className="flex-shrink-0 text-muted-foreground"
              />
              <h4 className="truncate font-medium text-foreground">
                {lesson.title}
              </h4>
              <span
                className={cn(
                  'flex-shrink-0 rounded-full px-3 py-1 font-medium text-xs backdrop-blur-sm',
                  getContentTypeColor(lesson.contentType)
                )}
              >
                {lesson.contentType.toLowerCase()}
              </span>
              {lesson.isFreePreview && (
                <span className="flex flex-shrink-0 items-center rounded-full bg-green-100 px-3 py-1 font-medium text-green-700 text-xs backdrop-blur-sm dark:bg-green-900/20 dark:text-green-300">
                  <Eye size={10} className="mr-1" />
                  Free
                </span>
              )}
            </div>
            {lesson.description && (
              <p className="mb-2 line-clamp-2 text-muted-foreground text-sm">
                {lesson.description}
              </p>
            )}
            <div className="flex items-center space-x-3 text-muted-foreground text-xs">
              <span>Lesson {lesson.order}</span>
              {lesson.duration && <span>{lesson.duration}</span>}
            </div>
          </div>
        </div>

        {/* Lesson Actions */}
        <div className="ml-4 flex flex-shrink-0 items-center space-x-1">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={onEdit}
            className="h-7 w-7 rounded-lg p-0 transition-all duration-200 hover:bg-background/50"
            title="Edit lesson"
          >
            <Edit2 size={12} />
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={onDelete}
            className="h-7 w-7 rounded-lg p-0 text-destructive transition-all duration-200 hover:bg-destructive/10 hover:text-destructive"
            title="Delete lesson"
          >
            <Trash2 size={12} />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default LessonItem;
