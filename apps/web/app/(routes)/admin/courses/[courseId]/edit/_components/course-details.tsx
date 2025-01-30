'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@learnify/design-system/components/ui/card';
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
import type { EditCourseFormValues } from '../schema';

const courseLevels = [
  { value: CourseLevel.BEGINNER, label: 'Beginner' },
  { value: CourseLevel.INTERMEDIATE, label: 'Intermediate' },
  { value: CourseLevel.ADVANCED, label: 'Advanced' },
  { value: CourseLevel.ALL_LEVELS, label: 'All Levels' },
];

interface DynamicListProps {
  name: 'learningGoals' | 'requirements';
  title: string;
  placeholder: string;
  form: UseFormReturn<EditCourseFormValues>;
  minItems?: number;
  maxItems?: number;
}

function DynamicList({
  name,
  title,
  placeholder,
  form,
  minItems = 2,
  maxItems = 15,
}: DynamicListProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="font-semibold text-lg">{title}</CardTitle>
        <FormField
          control={form.control}
          name={name}
          render={({ field }) => (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const nonEmptyItems = field.value.filter(
                  (item) => item.trim() !== ''
                );
                if (field.value.length >= maxItems) {
                  form.setError(name, {
                    type: 'manual',
                    message: `Maximum ${maxItems} items allowed`,
                  });
                  return;
                }
                if (nonEmptyItems.length === field.value.length) {
                  field.onChange([...field.value, '']);
                } else {
                  form.setError(name, {
                    type: 'manual',
                    message: `Please fill in all existing ${name
                      .replace(/([A-Z])/g, ' $1')
                      .toLowerCase()} before adding a new one`,
                  });
                }
              }}
              className="h-8"
              disabled={field.value.length >= maxItems}
            >
              <Plus className="mr-1 h-4 w-4" />
              Add
            </Button>
          )}
        />
      </CardHeader>
      <CardContent>
        <FormField
          control={form.control}
          name={name}
          render={({ field }) => (
            <FormItem>
              <div className="space-y-2">
                {field.value.map((item, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <Input
                      value={item}
                      onChange={(e) => {
                        const newItems = [...field.value];
                        newItems[index] = e.target.value;
                        field.onChange(newItems);
                        form.clearErrors(name);
                      }}
                      onBlur={() => {
                        if (!form.formState.touchedFields[name]) return;
                        const nonEmptyItems = field.value.filter(
                          (i) => i.trim() !== ''
                        );
                        if (nonEmptyItems.length < minItems) {
                          form.setError(name, {
                            type: 'manual',
                            message: `At least ${minItems} ${name
                              .replace(/([A-Z])/g, ' $1')
                              .toLowerCase()} are required`,
                          });
                        }
                      }}
                      placeholder={placeholder}
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        const newItems = field.value.filter(
                          (_, i) => i !== index
                        );
                        if (newItems.length < minItems) {
                          form.setError(name, {
                            type: 'manual',
                            message: `At least ${minItems} ${name
                              .replace(/([A-Z])/g, ' $1')
                              .toLowerCase()} are required`,
                          });
                        }
                        field.onChange(newItems);
                      }}
                      className="h-8 w-8"
                      disabled={field.value.length <= minItems}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                {field.value.length === 0 && (
                  <p className="text-muted-foreground text-sm">
                    No {name.replace(/([A-Z])/g, ' $1').toLowerCase()} added
                    yet.
                  </p>
                )}
              </div>
              {form.formState.touchedFields[name] && <FormMessage />}
            </FormItem>
          )}
        />
      </CardContent>
    </Card>
  );
}

interface CourseDetailsProps {
  form: UseFormReturn<EditCourseFormValues>;
}

export function CourseDetails({ form }: CourseDetailsProps) {
  return (
    <div className="space-y-4">
      <FormField
        control={form.control}
        name="level"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Level</FormLabel>
            <Select onValueChange={field.onChange} defaultValue={field.value}>
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Select course level" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {courseLevels.map((level) => (
                  <SelectItem key={level.value} value={level.value}>
                    {level.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />

      <DynamicList
        name="learningGoals"
        title="Learning Goals"
        placeholder="Enter a learning goal"
        form={form}
        minItems={2}
        maxItems={15}
      />

      <DynamicList
        name="requirements"
        title="Requirements"
        placeholder="Enter a requirement"
        form={form}
        minItems={1}
        maxItems={10}
      />
    </div>
  );
}
