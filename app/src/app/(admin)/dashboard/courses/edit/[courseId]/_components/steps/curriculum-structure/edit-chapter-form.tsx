'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Edit2 } from 'lucide-react';
import type React from 'react';
import { useCallback, useEffect, useState } from 'react';

interface EditChapterFormProps {
  initialTitle: string;
  initialDescription: string;
  onSave: (data: { title: string; description: string }) => void;
  onCancel: () => void;
}

const EditChapterForm: React.FC<EditChapterFormProps> = ({
  initialTitle,
  initialDescription,
  onSave,
  onCancel,
}) => {
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);

  // Sync local state when props change
  useEffect(() => {
    setTitle(initialTitle);
    setDescription(initialDescription);
  }, [initialTitle, initialDescription]);

  const handleSave = useCallback(
    (e?: React.MouseEvent) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (title.trim()) {
        onSave({ title: title.trim(), description: description.trim() });
      }
    },
    [title, description, onSave]
  );

  const handleKeyPress = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        handleSave();
      } else if (e.key === 'Escape') {
        onCancel();
      }
    },
    [handleSave, onCancel]
  );

  const handleCancel = useCallback(
    (e?: React.MouseEvent) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      onCancel();
    },
    [onCancel]
  );

  return (
    <div className="rounded-xl border-2 bg-card/50 p-4 backdrop-blur-sm">
      <div className="mb-3 flex items-center space-x-2">
        <Edit2 size={16} className="text-primary" />
        <h4 className="font-medium text-foreground">Edit Chapter</h4>
      </div>

      <div className="space-y-3">
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Chapter title"
          autoFocus
          onKeyDown={handleKeyPress}
          className="rounded-xl border-2 bg-background/50 backdrop-blur-sm transition-all duration-200 focus:border-primary focus:bg-background focus:ring-2 focus:ring-primary/20"
        />
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Chapter description"
          rows={2}
          onKeyDown={handleKeyPress}
          className="resize-none rounded-xl border-2 bg-background/50 backdrop-blur-sm transition-all duration-200 focus:border-primary focus:bg-background focus:ring-2 focus:ring-primary/20"
        />
        <div className="flex items-center justify-end space-x-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleCancel}
            className="rounded-xl border-2 bg-background/30 backdrop-blur-sm transition-all duration-200 hover:border-primary hover:bg-background/50"
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={!title.trim()}
            onClick={handleSave}
            className="rounded-xl"
          >
            Save
          </Button>
        </div>
      </div>
    </div>
  );
};

export default EditChapterForm;
