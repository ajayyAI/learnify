'use client';

import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { Lightbulb, Plus, Target, Trash2 } from 'lucide-react';
import type React from 'react';
import { useEffect } from 'react';
import { useFieldArray } from 'react-hook-form';
import { useCourseForm } from '../../shared/course-edit/form-context';
import FormSection from '../../shared/form-section';

const LearningObjectives: React.FC = () => {
  const { form } = useCourseForm();
  const { fields, append, remove, replace } = useFieldArray({
    control: form.control,
    // biome-ignore lint/suspicious/noExplicitAny: no
    name: 'courseInfo.learningObjectives' as any,
  });

  // Initialize with 3 empty objectives if none exist
  useEffect(() => {
    if (fields.length === 0) {
      replace(['', '', '']);
    }
  }, [fields.length, replace]);

  const clearAllObjectives = () => {
    replace(['', '', '']);
  };

  return (
    <FormSection
      title="Learning Objectives"
      description="What will students learn in your course? List at least 3 specific learning outcomes (industry standard)."
      icon={<Target size={20} />}
      className="rounded-xl border-2 bg-card/50 backdrop-blur-sm"
    >
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <span className="text-muted-foreground text-xs">
            {fields.length}/8 objectives
          </span>
        </div>
        {fields.length > 2 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={clearAllObjectives}
            className="h-auto p-0 text-muted-foreground text-xs hover:text-destructive"
          >
            Clear all
          </Button>
        )}
      </div>

      <div className="space-y-4">
        {fields.map((field, index) => (
          <FormField
            key={field.id}
            control={form.control}
            name={`courseInfo.learningObjectives.${index}`}
            render={({ field }) => (
              <FormItem>
                <div className="flex items-start space-x-3">
                  <div className="mt-3 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 backdrop-blur-sm">
                    <span className="font-medium text-primary text-sm">
                      {index + 1}
                    </span>
                  </div>
                  <FormControl>
                    <Textarea
                      placeholder={`Learning objective ${index + 1}...`}
                      rows={2}
                      className="resize-none rounded-xl border-2 bg-background/50 backdrop-blur-sm transition-all duration-200 focus:border-primary focus:bg-background focus:ring-2 focus:ring-primary/20"
                      {...field}
                    />
                  </FormControl>
                  {fields.length > 2 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => remove(index)}
                      className="mt-2 flex-shrink-0 rounded-xl text-muted-foreground transition-all duration-200 hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 size={16} />
                    </Button>
                  )}
                </div>
                <FormMessage className="ml-11" />
              </FormItem>
            )}
          />
        ))}
      </div>

      {/* Array-level validation message */}
      <FormField
        control={form.control}
        name="courseInfo.learningObjectives"
        render={() => (
          <FormItem>
            <FormMessage />
          </FormItem>
        )}
      />

      {fields.length < 8 && (
        <Button
          type="button"
          variant="outline"
          onClick={() => append('')}
          className="mt-6 rounded-xl border-2 border-dashed bg-background/30 backdrop-blur-sm transition-all duration-200 hover:border-primary hover:bg-background/50"
        >
          <Plus size={16} className="mr-2" />
          Add Learning Objective
        </Button>
      )}

      <div className="mt-8 rounded-xl border-2 bg-accent/10 p-6 backdrop-blur-sm">
        <div className="flex items-start space-x-3">
          <Lightbulb size={16} className="mt-0.5 text-yellow-500" />
          <div>
            <h4 className="mb-2 font-medium text-sm text-yellow-600">
              Industry Standards
            </h4>
            <ul className="list-inside list-disc space-y-1 text-muted-foreground text-xs">
              <li>Minimum 3 objectives required (industry standard)</li>
              <li>Each objective: 10-200 characters</li>
              <li>Start with action verbs (create, build, analyze, design)</li>
              <li>Be specific and focus on measurable outcomes</li>
            </ul>
          </div>
        </div>
      </div>
    </FormSection>
  );
};

export default LearningObjectives;
