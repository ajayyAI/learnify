'use client';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Check, CheckSquare, Plus, Trash2 } from 'lucide-react';
import type React from 'react';
import type {
  FieldErrors,
  UseFormRegister,
  UseFormSetValue,
  UseFormWatch,
} from 'react-hook-form';
import type { CourseFormData } from './types';

interface PrerequisitesProps {
  register: UseFormRegister<CourseFormData>;
  setValue: UseFormSetValue<CourseFormData>;
  watch: UseFormWatch<CourseFormData>;
  errors: FieldErrors<CourseFormData>;
}

const Prerequisites: React.FC<PrerequisitesProps> = ({
  register,
  setValue,
  watch,
  errors,
}) => {
  const prerequisites = watch('prerequisites') || [''];
  const commonPrerequisites = [
    'Basic computer skills',
    'High school mathematics',
    'Previous programming experience',
    'Familiarity with web browsers',
    'Access to a computer',
    'English proficiency',
  ];

  const addPrerequisite = () => {
    if (prerequisites.length < 6) {
      setValue('prerequisites', [...prerequisites, '']);
    }
  };

  const removePrerequisite = (index: number) => {
    if (prerequisites.length > 1) {
      const newPrerequisites = prerequisites.filter((_, i) => i !== index);
      setValue('prerequisites', newPrerequisites);
    }
  };

  const updatePrerequisite = (index: number, value: string) => {
    const newPrerequisites = [...prerequisites];
    newPrerequisites[index] = value;
    setValue('prerequisites', newPrerequisites);
  };

  const addCommonPrerequisite = (item: string) => {
    if (prerequisites.length < 6 && !prerequisites.includes(item)) {
      if (prerequisites.length === 1 && prerequisites[0] === '') {
        setValue('prerequisites', [item]);
      } else {
        setValue('prerequisites', [...prerequisites, item]);
      }
    }
  };

  return (
    <div className="rounded-lg border bg-card p-6">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <CheckSquare size={20} className="text-primary" />
          <h3 className="font-semibold text-lg">Prerequisites</h3>
        </div>
        <span className="text-muted-foreground text-xs">
          {prerequisites.length}/6
        </span>
      </div>

      <p className="mb-4 text-muted-foreground text-sm">
        What should students know before taking your course? Leave empty if none
        are required.
      </p>

      <div className="space-y-3">
        {prerequisites.map((prerequisite, index) => (
          <div key={index} className="flex items-start space-x-3">
            <div className="mt-2 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-secondary/20">
              <Check size={12} className="text-secondary" />
            </div>

            <div className="flex-1">
              <Textarea
                value={prerequisite}
                onChange={(e) => updatePrerequisite(index, e.target.value)}
                placeholder={
                  index === 0 && prerequisites.length === 1
                    ? 'No prerequisites required (optional)'
                    : `Prerequisite ${index + 1}...`
                }
                rows={2}
                className="resize-none"
              />
            </div>

            {prerequisites.length > 1 && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => removePrerequisite(index)}
                className="mt-1 flex-shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 size={16} />
              </Button>
            )}
          </div>
        ))}
      </div>

      {prerequisites.length < 6 && (
        <Button
          type="button"
          variant="outline"
          onClick={addPrerequisite}
          className="mt-4"
        >
          <Plus size={16} className="mr-2" />
          Add Prerequisite
        </Button>
      )}

      <div className="mt-6 rounded-lg border bg-background p-4">
        <h4 className="mb-2 font-medium text-sm">Common Prerequisites</h4>
        <div className="flex flex-wrap gap-2">
          {commonPrerequisites.map((item, index) => (
            <button
              key={index}
              type="button"
              onClick={() => addCommonPrerequisite(item)}
              className="rounded-full border px-3 py-1 text-muted-foreground text-xs transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              {item}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Prerequisites;
