'use client';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Lightbulb, Plus, Target, Trash2 } from 'lucide-react';
import type React from 'react';
import type {
  FieldErrors,
  UseFormRegister,
  UseFormSetValue,
  UseFormWatch,
} from 'react-hook-form';
import type { CourseFormData } from './types';

interface LearningObjectivesProps {
  register: UseFormRegister<CourseFormData>;
  setValue: UseFormSetValue<CourseFormData>;
  watch: UseFormWatch<CourseFormData>;
  errors: FieldErrors<CourseFormData>;
}

const LearningObjectives: React.FC<LearningObjectivesProps> = ({
  register,
  setValue,
  watch,
  errors,
}) => {
  const objectives = watch('learningObjectives') || [''];

  const addObjective = () => {
    if (objectives.length < 8) {
      setValue('learningObjectives', [...objectives, '']);
    }
  };

  const removeObjective = (index: number) => {
    if (objectives.length > 1) {
      const newObjectives = objectives.filter((_, i) => i !== index);
      setValue('learningObjectives', newObjectives);
    }
  };

  const updateObjective = (index: number, value: string) => {
    const newObjectives = [...objectives];
    newObjectives[index] = value;
    setValue('learningObjectives', newObjectives);
  };

  return (
    <div className="rounded-lg border bg-card p-6">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Target size={20} className="text-primary" />
          <h3 className="font-semibold text-lg">Learning Objectives</h3>
        </div>
        <span className="text-muted-foreground text-xs">
          {objectives.length}/8
        </span>
      </div>

      <p className="mb-4 text-muted-foreground text-sm">
        What will students learn in your course? List the key learning outcomes
        and skills they'll gain.
      </p>

      <div className="space-y-3">
        {objectives.map((objective, index) => (
          <div key={index} className="flex items-start space-x-3">
            <div className="mt-2 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
              <span className="font-medium text-primary text-xs">
                {index + 1}
              </span>
            </div>

            <div className="flex-1">
              <Textarea
                value={objective}
                onChange={(e) => updateObjective(index, e.target.value)}
                placeholder={`Learning objective ${index + 1}...`}
                rows={2}
                className="resize-none"
              />
            </div>

            {objectives.length > 1 && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => removeObjective(index)}
                className="mt-1 flex-shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 size={16} />
              </Button>
            )}
          </div>
        ))}
      </div>

      {objectives.length < 8 && (
        <Button
          type="button"
          variant="outline"
          onClick={addObjective}
          className="mt-4"
        >
          <Plus size={16} className="mr-2" />
          Add Learning Objective
        </Button>
      )}

      <div className="mt-6 rounded-lg border bg-accent/50 p-4">
        <div className="flex items-start space-x-2">
          <Lightbulb size={16} className="mt-0.5 text-yellow-500" />
          <div>
            <h4 className="mb-1 font-medium text-sm">Writing Tips</h4>
            <ul className="list-inside list-disc space-y-1 text-muted-foreground text-xs">
              <li>
                Start with action verbs (learn, understand, create, analyze)
              </li>
              <li>Be specific about what students will achieve</li>
              <li>Focus on practical skills and knowledge</li>
              <li>Keep each objective clear and measurable</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LearningObjectives;
