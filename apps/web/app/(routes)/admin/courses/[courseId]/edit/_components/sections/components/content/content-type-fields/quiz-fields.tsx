'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { Card } from '@learnify/design-system/components/ui/card';
import { Input } from '@learnify/design-system/components/ui/input';
import { Label } from '@learnify/design-system/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@learnify/design-system/components/ui/select';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import type { Content, QuizContent, QuizQuestion } from '@learnify/types';
import { ContentType } from '@learnify/types';
import { PlusIcon, XIcon } from 'lucide-react';

interface QuizFieldsProps {
  content: Content;
  onUpdate: (updates: Partial<QuizContent>) => void;
}

export function QuizFields({ content, onUpdate }: QuizFieldsProps) {
  // Type guard to ensure content is QuizContent
  if (content.type !== ContentType.QUIZ) return null;
  const quizContent = content as QuizContent;

  const addQuestion = () => {
    const newQuestion: QuizQuestion = {
      question: '',
      options: ['', '', '', ''],
      correctOption: 0,
      explanation: '',
    };
    onUpdate({
      type: ContentType.QUIZ,
      questions: [...(quizContent.questions || []), newQuestion],
    });
  };

  const updateQuestion = (index: number, updates: Partial<QuizQuestion>) => {
    const updatedQuestions = [...(quizContent.questions || [])];
    updatedQuestions[index] = { ...updatedQuestions[index], ...updates };
    onUpdate({
      type: ContentType.QUIZ,
      questions: updatedQuestions,
    });
  };

  const removeQuestion = (index: number) => {
    const updatedQuestions = (quizContent.questions || []).filter(
      (_, i) => i !== index
    );
    onUpdate({
      type: ContentType.QUIZ,
      questions: updatedQuestions,
    });
  };

  return (
    <Card className="p-4">
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="passingScore" className="font-medium text-sm">
              Passing Score (%)
            </Label>
            <Input
              id="passingScore"
              type="number"
              min="0"
              max="100"
              value={quizContent.passingScore || ''}
              onChange={(e) =>
                onUpdate({
                  type: ContentType.QUIZ,
                  passingScore: Number.parseInt(e.target.value, 10) || 0,
                })
              }
              placeholder="Enter passing score"
              className="h-9 border-input bg-transparent text-sm shadow-sm focus-visible:ring-0"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="timeLimit" className="font-medium text-sm">
              Time Limit (minutes)
            </Label>
            <Input
              id="timeLimit"
              type="number"
              min="0"
              value={quizContent.timeLimit || ''}
              onChange={(e) =>
                onUpdate({
                  type: ContentType.QUIZ,
                  timeLimit: Number.parseInt(e.target.value, 10) || 0,
                })
              }
              placeholder="Enter time limit"
              className="h-9 border-input bg-transparent text-sm shadow-sm focus-visible:ring-0"
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label className="font-medium text-sm">Questions</Label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addQuestion}
            >
              <PlusIcon className="mr-2 h-4 w-4" />
              Add Question
            </Button>
          </div>

          {(quizContent.questions || []).map((question, questionIndex) => (
            <div
              key={questionIndex}
              className="relative space-y-4 rounded-lg border bg-muted/5 p-4"
            >
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute top-2 right-2 h-8 w-8 rounded-full hover:bg-destructive/10 hover:text-destructive"
                onClick={() => removeQuestion(questionIndex)}
              >
                <XIcon className="h-4 w-4" />
              </Button>

              <div className="space-y-2">
                <Label
                  htmlFor={`question-${questionIndex}`}
                  className="font-medium text-sm"
                >
                  Question {questionIndex + 1}
                </Label>
                <Textarea
                  id={`question-${questionIndex}`}
                  value={question.question}
                  onChange={(e) =>
                    updateQuestion(questionIndex, { question: e.target.value })
                  }
                  placeholder="Enter your question"
                  className="min-h-[80px] resize-none border-input bg-transparent text-sm shadow-sm focus-visible:ring-0"
                />
              </div>

              <div className="space-y-4">
                <Label className="font-medium text-sm">Options</Label>
                {question.options.map((option, optionIndex) => (
                  <div key={optionIndex} className="flex items-center gap-2">
                    <Input
                      value={option}
                      onChange={(e) => {
                        const newOptions = [...question.options];
                        newOptions[optionIndex] = e.target.value;
                        updateQuestion(questionIndex, { options: newOptions });
                      }}
                      placeholder={`Option ${optionIndex + 1}`}
                      className="h-9 border-input bg-transparent text-sm shadow-sm focus-visible:ring-0"
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor={`correct-${questionIndex}`}
                  className="font-medium text-sm"
                >
                  Correct Answer
                </Label>
                <Select
                  value={question.correctOption.toString()}
                  onValueChange={(value) =>
                    updateQuestion(questionIndex, {
                      correctOption: Number.parseInt(value, 10),
                    })
                  }
                >
                  <SelectTrigger
                    id={`correct-${questionIndex}`}
                    className="h-9 w-[200px] border-input bg-transparent text-sm shadow-sm focus:ring-0"
                  >
                    <SelectValue placeholder="Select correct answer" />
                  </SelectTrigger>
                  <SelectContent>
                    {question.options.map((option, optionIndex) => (
                      <SelectItem
                        key={optionIndex}
                        value={optionIndex.toString()}
                        className="text-sm"
                      >
                        Option {optionIndex + 1}
                        {option && `: ${option}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor={`explanation-${questionIndex}`}
                  className="font-medium text-sm"
                >
                  Explanation (Optional)
                </Label>
                <Textarea
                  id={`explanation-${questionIndex}`}
                  value={question.explanation || ''}
                  onChange={(e) =>
                    updateQuestion(questionIndex, {
                      explanation: e.target.value,
                    })
                  }
                  placeholder="Explain the correct answer"
                  className="min-h-[80px] resize-none border-input bg-transparent text-sm shadow-sm focus-visible:ring-0"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
