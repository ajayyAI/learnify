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
import { PlusCircle, X } from 'lucide-react';
import type { UseFormReturn } from 'react-hook-form';
import type { EditCourseFormValues } from '../schema';

const courseLevels = [
  { value: CourseLevel.BEGINNER, label: 'Beginner' },
  { value: CourseLevel.INTERMEDIATE, label: 'Intermediate' },
  { value: CourseLevel.ADVANCED, label: 'Advanced' },
  { value: CourseLevel.ALL_LEVELS, label: 'All Levels' },
];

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

      <Card>
        <CardHeader>
          <CardTitle>Learning Goals</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <FormField
              control={form.control}
              name="learningGoals"
              render={({ field }) => (
                <FormItem>
                  <div className="flex flex-col gap-2">
                    {field.value.map((goal, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <Input
                          value={goal}
                          onChange={(e) => {
                            const newGoals = [...field.value];
                            newGoals[index] = e.target.value;
                            field.onChange(newGoals);
                          }}
                          placeholder="Enter a learning goal"
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            const newGoals = field.value.filter(
                              (_, i) => i !== index
                            );
                            field.onChange(newGoals);
                          }}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => field.onChange([...field.value, ''])}
                    >
                      <PlusCircle className="mr-2 h-4 w-4" />
                      Add Learning Goal
                    </Button>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Requirements</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <FormField
              control={form.control}
              name="requirements"
              render={({ field }) => (
                <FormItem>
                  <div className="flex flex-col gap-2">
                    {field.value.map((requirement, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <Input
                          value={requirement}
                          onChange={(e) => {
                            const newRequirements = [...field.value];
                            newRequirements[index] = e.target.value;
                            field.onChange(newRequirements);
                          }}
                          placeholder="Enter a requirement"
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            const newRequirements = field.value.filter(
                              (_, i) => i !== index
                            );
                            field.onChange(newRequirements);
                          }}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => field.onChange([...field.value, ''])}
                    >
                      <PlusCircle className="mr-2 h-4 w-4" />
                      Add Requirement
                    </Button>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
