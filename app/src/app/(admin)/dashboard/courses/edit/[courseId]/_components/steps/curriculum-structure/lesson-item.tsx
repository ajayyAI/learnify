'use client';

import { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Edit2, 
  Trash2, 
  GripVertical,
  Play,
  FileText,
  HelpCircle,
  CheckSquare
} from 'lucide-react';
import type { Lesson } from '../../../store/course-form-store';

interface LessonItemProps {
  lesson: Lesson;
  onUpdate: (updates: Partial<Lesson>) => void;
  onDelete: () => void;
}

const LessonItem: React.FC<LessonItemProps> = ({
  lesson,
  onUpdate,
  onDelete,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    title: lesson.title,
    description: lesson.description,
    contentType: lesson.contentType,
    isFreePreview: lesson.isFreePreview,
  });

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: lesson.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const handleEdit = () => {
    setIsEditing(true);
    setEditData({
      title: lesson.title,
      description: lesson.description,
      contentType: lesson.contentType,
      isFreePreview: lesson.isFreePreview,
    });
  };

  const handleSave = () => {
    if (editData.title.trim()) {
      onUpdate(editData);
      setIsEditing(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditData({
      title: lesson.title,
      description: lesson.description,
      contentType: lesson.contentType,
      isFreePreview: lesson.isFreePreview,
    });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSave();
    } else if (e.key === 'Escape') {
      handleCancel();
    }
  };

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
        return 'bg-blue-100 text-blue-700';
      case 'DOCUMENT':
        return 'bg-green-100 text-green-700';
      case 'QUIZ':
        return 'bg-yellow-100 text-yellow-700';
      case 'ASSIGNMENT':
        return 'bg-purple-100 text-purple-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const ContentIcon = getContentTypeIcon(lesson.contentType);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'bg-background border rounded-lg p-3 transition-all duration-200',
        isDragging ? 'shadow-lg' : 'hover:border-primary/50'
      )}
    >
      {isEditing ? (
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Input
              value={editData.title}
              onChange={(e) => setEditData({ ...editData, title: e.target.value })}
              onKeyDown={handleKeyPress}
              placeholder="Lesson title"
              autoFocus
            />
            <Select
              value={editData.contentType}
              onValueChange={(value: 'VIDEO' | 'DOCUMENT' | 'QUIZ' | 'ASSIGNMENT') => 
                setEditData({ ...editData, contentType: value })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="VIDEO">Video</SelectItem>
                <SelectItem value="DOCUMENT">Document</SelectItem>
                <SelectItem value="QUIZ">Quiz</SelectItem>
                <SelectItem value="ASSIGNMENT">Assignment</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <Textarea
            value={editData.description}
            onChange={(e) => setEditData({ ...editData, description: e.target.value })}
            onKeyDown={handleKeyPress}
            placeholder="Lesson description"
            rows={2}
            className="resize-none"
          />

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Checkbox
                id={`free-preview-${lesson.id}`}
                checked={editData.isFreePreview}
                onCheckedChange={(checked) => 
                  setEditData({ ...editData, isFreePreview: checked as boolean })
                }
              />
              <label htmlFor={`free-preview-${lesson.id}`} className="text-sm text-muted-foreground">
                Free preview
              </label>
            </div>

            <div className="flex items-center space-x-2">
              <Button size="sm" onClick={handleSave}>
                Save
              </Button>
              <Button size="sm" variant="outline" onClick={handleCancel}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex items-start justify-between">
          <div className="flex items-start space-x-3 flex-1">
            {/* Drag Handle */}
            <button
              {...attributes}
              {...listeners}
              className="mt-1 p-1 rounded hover:bg-muted transition-colors cursor-grab active:cursor-grabbing"
            >
              <GripVertical size={14} className="text-muted-foreground" />
            </button>

            {/* Lesson Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2 mb-1">
                <ContentIcon size={14} className="text-muted-foreground" />
                <h4 className="font-medium text-foreground">
                  {lesson.title}
                </h4>
                <span className={cn(
                  'text-xs px-2 py-1 rounded',
                  getContentTypeColor(lesson.contentType)
                )}>
                  {getContentTypeBadge(lesson.contentType)}
                </span>
                {lesson.isFreePreview && (
                  <span className="text-xs px-2 py-1 rounded bg-green-100 text-green-700">
                    Free
                  </span>
                )}
              </div>
              
              {lesson.description && (
                <p className="text-muted-foreground text-sm mb-2">
                  {lesson.description}
                </p>
              )}
              
              <div className="flex items-center space-x-3 text-xs text-muted-foreground">
                <span>Lesson {lesson.order}</span>
                {lesson.duration && (
                  <span>{lesson.duration}</span>
                )}
                {lesson.content && (
                  <span className="text-green-600">Uploaded</span>
                )}
              </div>
            </div>
          </div>

          {/* Lesson Actions */}
          <div className="flex items-center space-x-1 ml-4">
            <Button
              size="sm"
              variant="ghost"
              onClick={handleEdit}
              className="h-8 w-8 p-0"
            >
              <Edit2 size={14} />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={onDelete}
              className="h-8 w-8 p-0 text-destructive hover:text-destructive"
            >
              <Trash2 size={14} />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default LessonItem; 