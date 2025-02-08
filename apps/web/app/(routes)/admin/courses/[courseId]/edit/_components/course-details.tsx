'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@learnify/design-system/components/ui/form';
import { Input } from '@learnify/design-system/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@learnify/design-system/components/ui/select';
import { CourseLevel } from '@learnify/types';
import { Plus, X } from 'lucide-react';
import type { UseFormReturn } from 'react-hook-form';
import type { EditCourseFormValues } from '../../course-schema';

const courseLevels = [
  { value: CourseLevel.BEGINNER, label: 'Beginner' },
  { value: CourseLevel.INTERMEDIATE, label: 'Intermediate' },
  { value: CourseLevel.ADVANCED, label: 'Advanced' },
  { value: CourseLevel.ALL_LEVELS, label: 'All Levels' },
] as const;

interface CourseDetailsProps {
  form: UseFormReturn<EditCourseFormValues>;
}

export function CourseDetails({ form }: CourseDetailsProps) {
  return (
    <div className="space-y-6">
      {/* Level Select */}
      <FormField
        control={form.control}
        name="level"
        render={({ field, fieldState: { error, isTouched } }) => (
          <FormItem>
            <FormLabel className="font-medium text-sm">Course Level</FormLabel>
            <Select
              onValueChange={field.onChange}
              defaultValue={field.value}
              value={field.value}
            >
              <FormControl>
                <SelectTrigger className="transition-colors hover:border-primary/50">
                  <SelectValue placeholder="Select course level" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {courseLevels.map((level) => (
                  <SelectItem
                    key={level.value}
                    value={level.value}
                    className="focus:bg-primary/10"
                  >
                    {level.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {isTouched && error && (
              <FormMessage className="text-xs">{error.message}</FormMessage>
            )}
          </FormItem>
        )}
      />

      {/* Learning Goals */}
      <FormField
        control={form.control}
        name="learningGoals"
        render={({ field, fieldState: { error, isTouched } }) => {
          // Check if at least one nonempty goal exists in the array.
          const hasNonEmptyValue =
            Array.isArray(field.value) &&
            field.value.some((item) => item.trim() !== '');

          return (
            <FormItem>
              <FormLabel className="font-medium text-sm">
                Learning Goals
              </FormLabel>
              <div className="space-y-3">
                {(field.value || []).map((item, index) => (
                  <div key={index} className="group flex items-center gap-2">
                    <Input
                      value={item}
                      onChange={(e) => {
                        const newValues = [...(field.value || [])];
                        newValues[index] = e.target.value;
                        field.onChange(newValues);
                      }}
                      placeholder={`Enter learning goal #${index + 1}`}
                      className="pr-12 transition-colors focus-visible:ring-primary/50"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        const newValues = (field.value || []).filter(
                          (_, i) => i !== index
                        );
                        field.onChange(newValues);
                      }}
                      className="-ml-11 h-8 w-8 opacity-0 transition-opacity group-hover:opacity-100"
                      disabled={(field.value || []).length <= 2}
                    >
                      <X className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    field.onChange([...(field.value || []), '']);
                  }}
                  className="mt-2 w-full hover:border-primary/50 hover:bg-primary/5 sm:w-auto"
                  disabled={(field.value || []).length >= 15}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Goal
                  <span className="ml-2 text-muted-foreground text-xs">
                    {(field.value || []).length}/15
                  </span>
                </Button>
              </div>
              {isTouched && error && hasNonEmptyValue && (
                <FormMessage className="text-xs">{error.message}</FormMessage>
              )}
            </FormItem>
          );
        }}
      />

      {/* Requirements */}
      <FormField
        control={form.control}
        name="requirements"
        render={({ field, fieldState: { error, isTouched } }) => {
          const hasNonEmptyValue =
            Array.isArray(field.value) &&
            field.value.some((item) => item.trim() !== '');

          return (
            <FormItem>
              <FormLabel className="font-medium text-sm">
                Requirements
              </FormLabel>
              <div className="space-y-3">
                {(field.value || []).map((item, index) => (
                  <div key={index} className="group flex items-center gap-2">
                    <Input
                      value={item}
                      onChange={(e) => {
                        const newValues = [...(field.value || [])];
                        newValues[index] = e.target.value;
                        field.onChange(newValues);
                      }}
                      placeholder={`Enter requirement #${index + 1}`}
                      className="pr-12 transition-colors focus-visible:ring-primary/50"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        const newValues = (field.value || []).filter(
                          (_, i) => i !== index
                        );
                        field.onChange(newValues);
                      }}
                      className="-ml-11 h-8 w-8 opacity-0 transition-opacity group-hover:opacity-100"
                      disabled={(field.value || []).length <= 1}
                    >
                      <X className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    field.onChange([...(field.value || []), '']);
                  }}
                  className="mt-2 w-full hover:border-primary/50 hover:bg-primary/5 sm:w-auto"
                  disabled={(field.value || []).length >= 10}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Requirement
                  <span className="ml-2 text-muted-foreground text-xs">
                    {(field.value || []).length}/10
                  </span>
                </Button>
              </div>
              {isTouched && error && hasNonEmptyValue && (
                <FormMessage className="text-xs">{error.message}</FormMessage>
              )}
            </FormItem>
          );
        }}
      />
    </div>
  );
}
