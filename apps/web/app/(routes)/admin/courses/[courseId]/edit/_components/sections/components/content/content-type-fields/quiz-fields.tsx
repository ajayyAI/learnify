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
import type { QuizContent } from '@learnify/types';
import { useFieldArray, useFormContext } from 'react-hook-form';

export function QuizFields() {
  const form = useFormContext<QuizContent>();

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'questions',
  });

  return (
    <Card className="p-4">
      <div className="flex flex-col space-y-2">
        <FormField
          control={form.control}
          name="passingScore"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Passing Score (%)</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  {...field}
                  value={field.value || 0}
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

        <FormField
          control={form.control}
          name="timeLimit"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Time Limit (minutes)</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min={0}
                  {...field}
                  value={field.value || 0}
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
            <FormLabel>Questions</FormLabel>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                append({
                  question: '',
                  options: ['', '', '', ''],
                  correctOption: 0,
                  explanation: '',
                })
              }
            >
              <PlusIcon className="mr-2 h-4 w-4" />
              Add Question
            </Button>
          </div>

          {fields.map((field, index) => (
            <Card key={field.id} className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 space-y-4">
                  <FormField
                    control={form.control}
                    name={`questions.${index}.question`}
                    render={({ field: questionField }) => (
                      <FormItem>
                        <FormLabel>Question {index + 1}</FormLabel>
                        <FormControl>
                          <Textarea
                            {...questionField}
                            value={questionField.value || ''}
                            placeholder="Enter your question"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="space-y-2">
                    <FormLabel>Options</FormLabel>
                    {field.options.map((_, optionIndex) => (
                      <FormField
                        key={optionIndex}
                        control={form.control}
                        name={`questions.${index}.options.${optionIndex}`}
                        render={({ field: optionField }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                {...optionField}
                                value={optionField.value || ''}
                                placeholder={`Option ${optionIndex + 1}`}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    ))}
                  </div>

                  <FormField
                    control={form.control}
                    name={`questions.${index}.correctOption`}
                    render={({ field: correctOptionField }) => (
                      <FormItem>
                        <FormLabel>Correct Option</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            max={4}
                            {...correctOptionField}
                            value={(correctOptionField.value || 0) + 1}
                            onChange={(e) =>
                              correctOptionField.onChange(
                                e.target.value === ''
                                  ? 0
                                  : Number(e.target.value) - 1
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
                    name={`questions.${index}.explanation`}
                    render={({ field: explanationField }) => (
                      <FormItem>
                        <FormLabel>Explanation (Optional)</FormLabel>
                        <FormControl>
                          <Textarea
                            {...explanationField}
                            value={explanationField.value || ''}
                            placeholder="Explain the correct answer"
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
