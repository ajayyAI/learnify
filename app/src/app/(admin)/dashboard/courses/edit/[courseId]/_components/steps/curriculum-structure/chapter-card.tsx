'use client';

import { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  ChevronUp, 
  ChevronDown, 
  Edit2, 
  Copy, 
  Trash2, 
  Plus, 
  GripVertical,
  Play,
  FileText
} from 'lucide-react';
import type { Chapter, Lesson } from '../../../store/course-form-store';
import LessonItem from './lesson-item';

interface ChapterCardProps {
  chapter: Chapter;
  isExpanded: boolean;
  onToggle: () => void;
  onUpdate: (updates: Partial<Chapter>) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onAddLesson: (lessonData: Partial<Lesson>) => void;
  onUpdateLesson: (lessonId: string, updates: Partial<Lesson>) => void;
  onDeleteLesson: (lessonId: string) => void;
}

const ChapterCard: React.FC<ChapterCardProps> = ({
  chapter,
  isExpanded,
  onToggle,
  onUpdate,
  onDelete,
  onDuplicate,
  onAddLesson,
  onUpdateLesson,
  onDeleteLesson,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [isAddingLesson, setIsAddingLesson] = useState(false);
  const [editData, setEditData] = useState({
    title: chapter.title,
    description: chapter.description,
  });
  const [newLessonData, setNewLessonData] = useState<{
    title: string;
    description: string;
    contentType: 'VIDEO' | 'DOCUMENT' | 'QUIZ' | 'ASSIGNMENT';
  }>({
    title: '',
    description: '',
    contentType: 'VIDEO',
  });

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: chapter.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const handleEdit = () => {
    setIsEditing(true);
    setEditData({
      title: chapter.title,
      description: chapter.description,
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
      title: chapter.title,
      description: chapter.description,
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

  const handleAddLesson = () => {
    if (newLessonData.title.trim()) {
      onAddLesson(newLessonData);
      setNewLessonData({
        title: '',
        description: '',
        contentType: 'VIDEO',
      });
      setIsAddingLesson(false);
    }
  };

  const cancelAddLesson = () => {
    setIsAddingLesson(false);
    setNewLessonData({
      title: '',
      description: '',
      contentType: 'VIDEO',
    });
  };

  const getTotalDuration = () => {
    return chapter.lessons.reduce((total, lesson) => {
      if (lesson.duration) {
        const [minutes, seconds] = lesson.duration.split(':').map(Number);
        return total + minutes * 60 + seconds;
      }
      return total;
    }, 0);
  };

  const formatDuration = (totalSeconds: number) => {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${String(seconds).padStart(2, '0')}`;
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'bg-card border rounded-lg transition-all duration-200',
        isDragging ? 'shadow-lg' : 'hover:border-primary/50'
      )}
    >
      {/* Chapter Header */}
      <div className="p-4 border-b">
        <div className="flex items-start justify-between">
          <div className="flex items-start space-x-3 flex-1">
            {/* Drag Handle */}
            <button
              {...attributes}
              {...listeners}
              className="mt-1 p-1 rounded hover:bg-muted transition-colors cursor-grab active:cursor-grabbing"
            >
              <GripVertical size={16} className="text-muted-foreground" />
            </button>

            {/* Chapter Content */}
            <div className="flex-1 min-w-0">
              {isEditing ? (
                <div className="space-y-3">
                  <Input
                    value={editData.title}
                    onChange={(e) => setEditData({ ...editData, title: e.target.value })}
                    onKeyDown={handleKeyPress}
                    placeholder="Chapter title"
                    autoFocus
                  />
                  <Textarea
                    value={editData.description}
                    onChange={(e) => setEditData({ ...editData, description: e.target.value })}
                    onKeyDown={handleKeyPress}
                    placeholder="Chapter description"
                    rows={2}
                    className="resize-none"
                  />
                  <div className="flex items-center space-x-2">
                    <Button size="sm" onClick={handleSave}>
                      Save
                    </Button>
                    <Button size="sm" variant="outline" onClick={handleCancel}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex items-center space-x-2 mb-1">
                    <h3 className="text-lg font-semibold text-foreground">
                      {chapter.title}
                    </h3>
                    <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded">
                      Chapter {chapter.order}
                    </span>
                  </div>
                  <p className="text-muted-foreground text-sm">
                    {chapter.description}
                  </p>
                  <div className="flex items-center space-x-4 mt-2 text-xs text-muted-foreground">
                    <span>{chapter.lessons.length} lessons</span>
                    {getTotalDuration() > 0 && (
                      <span>{formatDuration(getTotalDuration())} total</span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Chapter Actions */}
          {!isEditing && (
            <div className="flex items-center space-x-1 ml-4">
              <Button
                size="sm"
                variant="ghost"
                onClick={onToggle}
                className="h-8 w-8 p-0"
              >
                {isExpanded ? (
                  <ChevronUp size={16} />
                ) : (
                  <ChevronDown size={16} />
                )}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={handleEdit}
                className="h-8 w-8 p-0"
              >
                <Edit2 size={16} />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={onDuplicate}
                className="h-8 w-8 p-0"
              >
                <Copy size={16} />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={onDelete}
                className="h-8 w-8 p-0 text-destructive hover:text-destructive"
              >
                <Trash2 size={16} />
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Chapter Content - Lessons */}
      {isExpanded && (
        <div className="p-4">
          <div className="space-y-3">
            {/* Existing Lessons */}
            {chapter.lessons.map((lesson) => (
              <LessonItem
                key={lesson.id}
                lesson={lesson}
                onUpdate={(updates) => onUpdateLesson(lesson.id, updates)}
                onDelete={() => onDeleteLesson(lesson.id)}
              />
            ))}

            {/* Add New Lesson */}
            {isAddingLesson ? (
              <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <Input
                    value={newLessonData.title}
                    onChange={(e) => setNewLessonData({ ...newLessonData, title: e.target.value })}
                    placeholder="Lesson title"
                    autoFocus
                  />
                  <Select
                    value={newLessonData.contentType}
                    onValueChange={(value) => 
                      setNewLessonData({ ...newLessonData, contentType: value as 'VIDEO' | 'DOCUMENT' | 'QUIZ' | 'ASSIGNMENT' })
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
                  value={newLessonData.description}
                  onChange={(e) => setNewLessonData({ ...newLessonData, description: e.target.value })}
                  placeholder="Lesson description"
                  rows={2}
                  className="resize-none"
                />

                <div className="flex items-center space-x-2">
                  <Button size="sm" onClick={handleAddLesson}>
                    Add Lesson
                  </Button>
                  <Button size="sm" variant="outline" onClick={cancelAddLesson}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                variant="outline"
                onClick={() => setIsAddingLesson(true)}
                className="w-full border-dashed"
              >
                <Plus size={16} className="mr-2" />
                Add Lesson
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ChapterCard; 