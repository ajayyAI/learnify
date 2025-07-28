'use client';

import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { Check, CheckSquare, Plus, Trash2 } from 'lucide-react';
import type React from 'react';
import { useEffect } from 'react';
import { useFieldArray } from 'react-hook-form';
import { useCourseForm } from '../../shared/course-edit/form-context';
import FormSection from '../../shared/form-section';

const commonPrerequisites = [
  'Basic computer skills',
  'High school mathematics',
  'Previous programming experience',
  'Familiarity with web browsers',
  'Access to a computer',
  'English proficiency',
];

const Prerequisites: React.FC = () => {
  const { form } = useCourseForm();
  const { fields, append, remove, replace } = useFieldArray({
    control: form.control,
    // biome-ignore lint/suspicious/noExplicitAny: no
    name: 'courseInfo.prerequisites' as any,
  });

  // Initialize with one empty prerequisite if none exist
  useEffect(() => {
    if (fields.length === 0) {
      replace(['']);
    }
  }, [fields.length, replace]);

  const addCommonPrerequisite = (item: string) => {
    const currentPrerequisites = form.getValues('courseInfo.prerequisites');
    if (fields.length >= 6 || currentPrerequisites.includes(item)) return;

    // If the only prerequisite is an empty string, replace it
    if (fields.length === 1 && currentPrerequisites[0] === '') {
      form.setValue('courseInfo.prerequisites.0', item);
    } else {
      append(item);
    }
  };

  const clearAllPrerequisites = () => {
    replace(['']);
  };

  return (
    <FormSection
      title="Prerequisites"
      description="What should students know before taking your course? Each prerequisite: 5-150 characters. Leave empty if none required."
      icon={<CheckSquare size={20} />}
      className="rounded-xl border-2 bg-card/50 backdrop-blur-sm"
    >
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <span className="text-muted-foreground text-xs">
            {fields.length}/6 prerequisites
          </span>
        </div>
        {fields.length > 1 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={clearAllPrerequisites}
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
            name={`courseInfo.prerequisites.${index}`}
            render={({ field }) => (
              <FormItem>
                <div className="flex items-start space-x-3">
                  <div className="mt-3 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-secondary/20 backdrop-blur-sm">
                    <Check size={12} className="text-secondary-foreground" />
                  </div>
                  <FormControl>
                    <Textarea
                      placeholder={
                        index === 0 && fields.length === 1
                          ? 'No prerequisites required (optional)'
                          : `Prerequisite ${index + 1}...`
                      }
                      rows={2}
                      className="resize-none rounded-xl border-2 bg-background/50 backdrop-blur-sm transition-all duration-200 focus:border-primary focus:bg-background focus:ring-2 focus:ring-primary/20"
                      {...field}
                    />
                  </FormControl>
                  {fields.length > 1 && (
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
                <FormMessage className="ml-9" />
              </FormItem>
            )}
          />
        ))}
      </div>

      {/* Array-level validation message */}
      <FormField
        control={form.control}
        name="courseInfo.prerequisites"
        render={() => (
          <FormItem>
            <FormMessage />
          </FormItem>
        )}
      />

      {fields.length < 6 && (
        <Button
          type="button"
          variant="outline"
          onClick={() => append('')}
          className="mt-6 rounded-xl border-2 border-dashed bg-background/30 backdrop-blur-sm transition-all duration-200 hover:border-primary hover:bg-background/50"
        >
          <Plus size={16} className="mr-2" />
          Add Prerequisite
        </Button>
      )}

      <div className="mt-8 rounded-xl border-2 bg-background/30 p-6 backdrop-blur-sm">
        <h4 className="mb-4 font-medium text-foreground text-sm">
          Common Prerequisites
        </h4>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {commonPrerequisites.map((item, index) => (
            <button
              key={index}
              type="button"
              onClick={() => addCommonPrerequisite(item)}
              className="rounded-xl border-2 bg-background/50 px-4 py-3 text-left text-muted-foreground text-xs backdrop-blur-sm transition-all duration-200 hover:border-primary/50 hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
              disabled={form.watch('courseInfo.prerequisites').includes(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>
    </FormSection>
  );
};

export default Prerequisites;
