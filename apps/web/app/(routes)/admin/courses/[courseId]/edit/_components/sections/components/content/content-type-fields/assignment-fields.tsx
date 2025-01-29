'use client';

import { PlusIcon, TrashIcon } from '@radix-ui/react-icons';
import { Button } from '@learnify/design-system/components/ui/button';
import { Card } from '@learnify/design-system/components/ui/card';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@learnify/design-system/components/ui/form';
import { Input } from '@learnify/design-system/components/ui/input';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import { type Content, ContentType } from '@learnify/types';
import { useFieldArray, useFormContext } from 'react-hook-form';

interface AssignmentFieldsProps {
  content: Content;
}

export function AssignmentFields({ content }: AssignmentFieldsProps) {
  const form = useFormContext<Content>();
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'rubric',
  });

  if (content.type !== ContentType.ASSIGNMENT) return null;

  return (
    <Card className="p-4">
      <div className="flex flex-col space-y-2">
        <FormField
          control={form.control}
          name="instructions"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Instructions</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  value={field.value || ''}
                  placeholder="Enter detailed instructions for the assignment"
                  className="min-h-[200px]"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="dueDate"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Due Date</FormLabel>
              <FormControl>
                <Input
                  type="datetime-local"
                  {...field}
                  value={field.value || ''}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="maxAttempts"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Maximum Attempts</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min={1}
                  value={field.value || 1}
                  onChange={(e) =>
                    field.onChange(
                      e.target.value === '' ? '' : Number(e.target.value)
                    )
                  }
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <FormLabel>Rubric Criteria</FormLabel>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                append({
                  criterion: '',
                  points: 0,
                  description: '',
                })
              }
            >
              <PlusIcon className="mr-2 h-4 w-4" />
              Add Criterion
            </Button>
          </div>

          {fields.map((field, index) => (
            <Card key={field.id} className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 space-y-4">
                  <FormField
                    control={form.control}
                    name={`rubric.${index}.criterion`}
                    render={({ field: criterionField }) => (
                      <FormItem>
                        <FormLabel>Criterion {index + 1}</FormLabel>
                        <FormControl>
                          <Input
                            {...criterionField}
                            value={criterionField.value || ''}
                            placeholder="Enter criterion title"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name={`rubric.${index}.points`}
                    render={({ field: pointsField }) => (
                      <FormItem>
                        <FormLabel>Points</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            {...pointsField}
                            value={pointsField.value || 0}
                            onChange={(e) =>
                              pointsField.onChange(
                                e.target.value === ''
                                  ? ''
                                  : Number(e.target.value)
                              )
                            }
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name={`rubric.${index}.description`}
                    render={({ field: descriptionField }) => (
                      <FormItem>
                        <FormLabel>Description (Optional)</FormLabel>
                        <FormControl>
                          <Textarea
                            {...descriptionField}
                            value={descriptionField.value || ''}
                            placeholder="Describe the criterion"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => remove(index)}
                >
                  <TrashIcon className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </Card>
  );
}
