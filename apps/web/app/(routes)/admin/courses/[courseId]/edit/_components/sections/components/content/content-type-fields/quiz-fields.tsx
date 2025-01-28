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
import type { QuizContent, QuizQuestion } from '@learnify/types';
import { useFieldArray, useFormContext } from 'react-hook-form';

interface QuizFieldsProps {
  defaultValues?: Partial<QuizContent>;
}

// biome-ignore lint/correctness/noUnusedVariables: <explanation>
// biome-ignore lint/correctness/noUnusedFunctionParameters: <explanation>
export function QuizFields({ defaultValues }: QuizFieldsProps) {
  const form = useFormContext<QuizContent>();

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'questions',
  });

  const updateQuestion = (index: number, updates: Partial<QuizQuestion>) => {
    const currentQuestions = form.getValues('questions') || [];
    const updatedQuestions = [...currentQuestions];
    updatedQuestions[index] = { ...currentQuestions[index], ...updates };
    form.setValue('questions', updatedQuestions, { shouldValidate: true });
  };

  return (
    <div className="space-y-6">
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
                onChange={(e) => field.onChange(Number(e.target.value))}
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
                onChange={(e) => field.onChange(Number(e.target.value))}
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
                <FormItem>
                  <FormLabel>Question {index + 1}</FormLabel>
                  <FormControl>
                    <Textarea
                      value={field.question}
                      onChange={(e) =>
                        updateQuestion(index, { question: e.target.value })
                      }
                      placeholder="Enter your question"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>

                <div className="space-y-2">
                  <FormLabel>Options</FormLabel>
                  {field.options.map((option, optionIndex) => (
                    <FormItem key={optionIndex}>
                      <FormControl>
                        <Input
                          value={option}
                          onChange={(e) => {
                            const newOptions = [...field.options];
                            newOptions[optionIndex] = e.target.value;
                            updateQuestion(index, { options: newOptions });
                          }}
                          placeholder={`Option ${optionIndex + 1}`}
                        />
                      </FormControl>
                    </FormItem>
                  ))}
                </div>

                <FormItem>
                  <FormLabel>Correct Option</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={1}
                      max={4}
                      value={field.correctOption + 1}
                      onChange={(e) =>
                        updateQuestion(index, {
                          correctOption: Number(e.target.value) - 1,
                        })
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>

                <FormItem>
                  <FormLabel>Explanation (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      value={field.explanation}
                      onChange={(e) =>
                        updateQuestion(index, { explanation: e.target.value })
                      }
                      placeholder="Explain the correct answer"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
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
  );
}
