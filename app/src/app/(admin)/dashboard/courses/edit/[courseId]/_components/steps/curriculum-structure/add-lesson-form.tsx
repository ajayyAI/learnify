'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import type * as z from 'zod';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { lessonSchema } from '@/hooks/course-form/schema';
import { FileText, Play, Plus } from 'lucide-react';
import { useCallback } from 'react';

// We need more fields for the add form to match the old design
const addLessonFormSchema = lessonSchema.pick({
  title: true,
  description: true,
  contentType: true,
  isFreePreview: true,
});

export type AddLessonFormValues = z.infer<typeof addLessonFormSchema>;

interface AddLessonFormProps {
  onAdd: (data: AddLessonFormValues) => void;
  onCancel: () => void;
}

const AddLessonForm: React.FC<AddLessonFormProps> = ({ onAdd, onCancel }) => {
  const form = useForm<AddLessonFormValues>({
    resolver: zodResolver(addLessonFormSchema),
    defaultValues: {
      title: '',
      description: '',
      contentType: 'VIDEO',
      isFreePreview: false,
    },
  });

  const onSubmit = useCallback(
    (data: AddLessonFormValues) => {
      onAdd(data);
      form.reset();
    },
    [onAdd, form]
  );

  const handleSave = useCallback(
    (e?: React.MouseEvent) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      form.handleSubmit(onSubmit)();
    },
    [form, onSubmit]
  );

  const handleKeyPress = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        form.handleSubmit(onSubmit)();
      } else if (e.key === 'Escape') {
        onCancel();
      }
    },
    [form, onSubmit, onCancel]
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

  const selectedContentType = form.watch('contentType');
  const isFreePreview = form.watch('isFreePreview');

  return (
    <div className="rounded-xl border-2 bg-background/50 p-4 backdrop-blur-sm">
      <div className="mb-3 flex items-center space-x-2">
        <Plus size={16} className="text-primary" />
        <h4 className="font-medium text-foreground">Add New Lesson</h4>
      </div>

      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <Input
              {...form.register('title')}
              placeholder="Lesson title"
              autoFocus
              onKeyDown={handleKeyPress}
              className="rounded-xl border-2 bg-background/50 backdrop-blur-sm transition-all duration-200 focus:border-primary focus:bg-background focus:ring-2 focus:ring-primary/20"
            />
            {form.formState.errors.title && (
              <p className="mt-1 text-destructive text-sm">
                {form.formState.errors.title.message}
              </p>
            )}
          </div>
          <div>
            <Select
              onValueChange={(value) =>
                form.setValue('contentType', value as any)
              }
              defaultValue={form.watch('contentType')}
            >
              <SelectTrigger className="rounded-xl border-2 bg-background/50 backdrop-blur-sm transition-all duration-200 focus:border-primary focus:ring-2 focus:ring-primary/20">
                <SelectValue placeholder="Select content type" />
              </SelectTrigger>
              <SelectContent className="rounded-xl border-2 bg-background/95 backdrop-blur-sm">
                <SelectItem value="VIDEO" className="rounded-lg">
                  Video Lesson
                </SelectItem>
                <SelectItem value="DOCUMENT" className="rounded-lg">
                  Document Lesson
                </SelectItem>
                <SelectItem value="QUIZ" className="rounded-lg">
                  Quiz
                </SelectItem>
                <SelectItem value="ASSIGNMENT" className="rounded-lg">
                  Assignment
                </SelectItem>
              </SelectContent>
            </Select>
            {form.formState.errors.contentType && (
              <p className="mt-1 text-destructive text-sm">
                {form.formState.errors.contentType.message}
              </p>
            )}
          </div>
        </div>

        <div>
          <Textarea
            {...form.register('description')}
            placeholder="Lesson description (optional)"
            rows={2}
            onKeyDown={handleKeyPress}
            className="resize-none rounded-xl border-2 bg-background/50 backdrop-blur-sm transition-all duration-200 focus:border-primary focus:bg-background focus:ring-2 focus:ring-primary/20"
          />
          {form.formState.errors.description && (
            <p className="mt-1 text-destructive text-sm">
              {form.formState.errors.description.message}
            </p>
          )}
        </div>

        {/* Free Preview Toggle */}
        <div className="flex items-center space-x-2">
          <Switch
            id="free-preview"
            checked={isFreePreview}
            onCheckedChange={(checked) =>
              form.setValue('isFreePreview', checked)
            }
          />
          <Label
            htmlFor="free-preview"
            className="text-muted-foreground text-sm"
          >
            Make this lesson a free preview
          </Label>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 text-muted-foreground text-sm">
            {selectedContentType === 'VIDEO' ? (
              <>
                <Play size={14} />
                <span>Video content will be uploaded in the next step</span>
              </>
            ) : (
              <>
                <FileText size={14} />
                <span>Document content will be created in the next step</span>
              </>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCancel}
              className="rounded-xl border-2 bg-background/30 backdrop-blur-sm transition-all duration-200 hover:border-primary hover:bg-background/50"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!form.watch('title')?.trim()}
              onClick={handleSave}
              className="rounded-xl"
            >
              Add Lesson
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddLessonForm;
