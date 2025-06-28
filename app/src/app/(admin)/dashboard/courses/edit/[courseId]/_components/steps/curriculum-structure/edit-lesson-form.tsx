'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import type * as z from 'zod';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form';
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
import { Edit2, FileText, Play } from 'lucide-react';
import type React from 'react';
import { useCallback } from 'react';

const editLessonFormSchema = lessonSchema.pick({
  title: true,
  description: true,
  contentType: true,
  isFreePreview: true,
});

type EditLessonFormValues = z.infer<typeof editLessonFormSchema>;

interface EditLessonFormProps {
  initialValues: EditLessonFormValues;
  isPublished: boolean;
  onSave: (data: EditLessonFormValues) => void;
  onCancel: () => void;
}

const EditLessonForm: React.FC<EditLessonFormProps> = ({
  initialValues,
  isPublished,
  onSave,
  onCancel,
}) => {
  const form = useForm<EditLessonFormValues>({
    resolver: zodResolver(editLessonFormSchema),
    defaultValues: initialValues,
  });

  const onSubmit = useCallback(
    (data: EditLessonFormValues) => {
      onSave(data);
    },
    [onSave]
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

  return (
    <div className="rounded-xl border-2 bg-background/50 p-4 backdrop-blur-sm">
      <div className="mb-3 flex items-center space-x-2">
        <Edit2 size={16} className="text-primary" />
        <h4 className="font-medium text-foreground">Edit Lesson</h4>
      </div>

      <Form {...form}>
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input
                      placeholder="Lesson title"
                      {...field}
                      onKeyDown={handleKeyPress}
                      className="rounded-xl border-2 bg-background/50 backdrop-blur-sm transition-all duration-200 focus:border-primary focus:bg-background focus:ring-2 focus:ring-primary/20"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="contentType"
              render={({ field }) => (
                <FormItem>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                    disabled={isPublished}
                  >
                    <FormControl>
                      <SelectTrigger className="rounded-xl border-2 bg-background/50 backdrop-blur-sm transition-all duration-200 focus:border-primary focus:ring-2 focus:ring-primary/20">
                        <SelectValue placeholder="Select content type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="rounded-xl border-2 bg-background/95 backdrop-blur-sm">
                      <SelectItem value="VIDEO" className="rounded-lg">
                        Video Lesson
                      </SelectItem>
                      <SelectItem value="DOCUMENT" className="rounded-lg">
                        Article Lesson
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  {isPublished && (
                    <p className="mt-1 text-muted-foreground text-xs">
                      Content type cannot be changed for a published lesson.
                    </p>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormControl>
                  <Textarea
                    placeholder="Lesson description (optional)"
                    rows={2}
                    {...field}
                    onKeyDown={handleKeyPress}
                    className="resize-none rounded-xl border-2 bg-background/50 backdrop-blur-sm transition-all duration-200 focus:border-primary focus:bg-background focus:ring-2 focus:ring-primary/20"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Free Preview Toggle */}
          <FormField
            control={form.control}
            name="isFreePreview"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center space-x-2">
                  <FormControl>
                    <Switch
                      id="free-preview-edit"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <Label
                    htmlFor="free-preview-edit"
                    className="text-muted-foreground text-sm"
                  >
                    Make this lesson a free preview
                  </Label>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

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
                  <span>Article content will be created in the next step</span>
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
                onClick={handleSave}
                className="rounded-xl"
              >
                Save
              </Button>
            </div>
          </div>
        </div>
      </Form>
    </div>
  );
};

export default EditLessonForm;
