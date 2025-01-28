'use client';

import { Draggable } from '@hello-pangea/dnd';
import {
  ChevronDownIcon,
  DragHandleDots2Icon,
  TrashIcon,
} from '@radix-ui/react-icons';
import { Badge } from '@learnify/design-system/components/ui/badge';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
} from '@learnify/design-system/components/ui/card';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@learnify/design-system/components/ui/collapsible';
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@learnify/design-system/components/ui/tooltip';
import { cn } from '@learnify/design-system/lib/utils';
import { type Content, ContentType, type Section } from '@learnify/types';
import { EyeIcon, Lock, LockOpen, PlusIcon } from 'lucide-react';

interface ContentEditorProps {
  section: Section;
  content: Content;
  index: number;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onUpdate: (updates: Partial<Content>) => void;
  onDelete: () => void;
}

const getContentTypeIcon = (type: ContentType): string => {
  switch (type) {
    case ContentType.VIDEO:
      return '📹';
    case ContentType.DOCUMENT:
      return '📄';
    case ContentType.QUIZ:
      return '📝';
    case ContentType.ASSIGNMENT:
      return '📚';
    default:
      return '📄';
  }
};

export function ContentEditor({
  section,
  content,
  index,
  isExpanded,
  onToggleExpand,
  onUpdate,
  onDelete,
}: ContentEditorProps) {
  return (
    <Draggable
      draggableId={`${section.id}-content-${content.id}`}
      index={index}
    >
      {/* biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation> */}
      {(provided, snapshot) => (
        <Card
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={cn(
            'group relative border-2 transition-all duration-200',
            snapshot.isDragging
              ? 'border-primary shadow-lg'
              : 'border-muted hover:border-muted-foreground/25',
            'focus-within:border-primary'
          )}
        >
          <Collapsible open={isExpanded} onOpenChange={onToggleExpand}>
            <CardHeader className="flex flex-row items-center space-x-4 space-y-0 bg-muted/5 py-4">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div
                      {...provided.dragHandleProps}
                      className="cursor-move opacity-0 transition-all group-hover:opacity-100"
                    >
                      <DragHandleDots2Icon className="h-5 w-5 text-muted-foreground hover:text-primary" />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="left">
                    <p className="text-sm">Drag to reorder content</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>

              <div className="flex flex-1 items-center space-x-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-base">
                  <span
                    className="text-lg"
                    role="img"
                    aria-label={content.type}
                  >
                    {getContentTypeIcon(content.type)}
                  </span>
                </div>
                <Input
                  value={content.title}
                  onChange={(e) =>
                    onUpdate({ type: content.type, title: e.target.value })
                  }
                  placeholder="Content title"
                  className="h-auto border-none bg-transparent px-0 font-medium focus-visible:ring-0"
                />
              </div>

              <div className="flex items-center space-x-4">
                <div className="hidden space-x-3 sm:flex">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Badge
                          variant={content.isPreview ? 'default' : 'outline'}
                          className="cursor-pointer transition-colors hover:bg-primary/90"
                          onClick={() =>
                            onUpdate({
                              type: content.type,
                              isPreview: !content.isPreview,
                            })
                          }
                        >
                          <EyeIcon className="mr-1 h-3 w-3" />
                          Preview
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent side="left" align="center">
                        <p className="text-sm">
                          {content.isPreview
                            ? 'Preview enabled - Content visible to non-enrolled users'
                            : 'Preview disabled - Content hidden from non-enrolled users'}
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>

                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Badge
                          variant={content.isFree ? 'default' : 'outline'}
                          className="cursor-pointer transition-colors hover:bg-primary/90"
                          onClick={() =>
                            onUpdate({
                              type: content.type,
                              isFree: !content.isFree,
                            })
                          }
                        >
                          {content.isFree ? (
                            <LockOpen className="mr-1 h-3 w-3" />
                          ) : (
                            <Lock className="mr-1 h-3 w-3" />
                          )}
                          {content.isFree ? 'Free' : 'Premium'}
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent side="left" align="center">
                        <p className="text-sm">
                          {content.isFree
                            ? 'Free content - Available to all users'
                            : 'Premium content - Only for enrolled users'}
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>

                <Select
                  value={content.type}
                  onValueChange={(value) =>
                    onUpdate({ type: value as ContentType })
                  }
                >
                  <SelectTrigger className="w-[140px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ContentType.VIDEO}>📹 Video</SelectItem>
                    <SelectItem value={ContentType.DOCUMENT}>
                      📄 Document
                    </SelectItem>
                    <SelectItem value={ContentType.QUIZ}>📝 Quiz</SelectItem>
                    <SelectItem value={ContentType.ASSIGNMENT}>
                      📚 Assignment
                    </SelectItem>
                  </SelectContent>
                </Select>

                <div className="flex items-center space-x-1.5">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <CollapsibleTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 hover:bg-muted"
                          >
                            <ChevronDownIcon
                              className={cn(
                                'h-4 w-4 transition-transform',
                                isExpanded && 'rotate-180'
                              )}
                            />
                            <span className="sr-only">Toggle content</span>
                          </Button>
                        </CollapsibleTrigger>
                      </TooltipTrigger>
                      <TooltipContent side="left">
                        <p className="text-sm">
                          {isExpanded ? 'Collapse content' : 'Expand content'}
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>

                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={onDelete}
                          className="h-8 w-8 p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <TrashIcon className="h-4 w-4" />
                          <span className="sr-only">Delete content</span>
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="left">
                        <p className="text-sm">Delete content</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
              </div>
            </CardHeader>

            <CollapsibleContent>
              <CardContent className="space-y-6 pt-0">
                <div className="space-y-6">
                  <div className="space-y-2">
                    <Label className="font-medium text-sm">Description</Label>
                    <Textarea
                      value={content.description || ''}
                      onChange={(e) =>
                        onUpdate({
                          type: content.type,
                          description: e.target.value,
                        })
                      }
                      placeholder="Enter content description"
                      className="min-h-[100px] resize-none"
                    />
                  </div>

                  {content.type === ContentType.VIDEO && (
                    <>
                      <div className="space-y-2">
                        <Label className="font-medium text-sm">Video URL</Label>
                        <div className="flex items-center space-x-2">
                          <Input
                            value={content.videoId || ''}
                            onChange={(e) =>
                              onUpdate({
                                type: content.type,
                                videoId: e.target.value,
                              })
                            }
                            placeholder="Enter video URL (YouTube, Vimeo, etc.)"
                            className="flex-1"
                          />
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              // TODO: Add video preview modal
                            }}
                            className="whitespace-nowrap"
                          >
                            Preview Video
                          </Button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="font-medium text-sm">
                          Duration (minutes)
                        </Label>
                        <Input
                          type="number"
                          min={0}
                          value={content.duration || 0}
                          onChange={(e) =>
                            onUpdate({
                              type: content.type,
                              duration: Number.parseInt(e.target.value) || 0,
                            })
                          }
                          placeholder="Enter video duration"
                          className="w-32"
                        />
                      </div>
                    </>
                  )}

                  {content.type === ContentType.DOCUMENT && (
                    <div className="space-y-2">
                      <Label className="font-medium text-sm">Content</Label>
                      <Textarea
                        value={content.content || ''}
                        onChange={(e) =>
                          onUpdate({
                            type: content.type,
                            content: e.target.value,
                          })
                        }
                        placeholder="Enter document content (supports Markdown)"
                        className="min-h-[200px] font-mono"
                      />
                      <p className="text-muted-foreground text-sm">
                        Supports Markdown formatting
                      </p>
                    </div>
                  )}

                  {content.type === ContentType.QUIZ && (
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label className="font-medium text-sm">
                            Time Limit (minutes)
                          </Label>
                          <Input
                            type="number"
                            min={0}
                            value={content.timeLimit || 0}
                            onChange={(e) =>
                              onUpdate({
                                type: content.type,
                                timeLimit: Number.parseInt(e.target.value) || 0,
                              })
                            }
                            placeholder="Enter time limit"
                            className="w-32"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label className="font-medium text-sm">
                            Passing Score (%)
                          </Label>
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            value={content.passingScore || 0}
                            onChange={(e) =>
                              onUpdate({
                                type: content.type,
                                passingScore:
                                  Number.parseInt(e.target.value) || 0,
                              })
                            }
                            placeholder="Enter passing score"
                            className="w-32"
                          />
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <Label className="font-medium text-sm">
                            Questions ({content.questions?.length || 0})
                          </Label>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const newQuestion = {
                                question: '',
                                options: ['', ''],
                                correctOption: 0,
                              };
                              onUpdate({
                                type: content.type,
                                questions: [
                                  ...(content.questions || []),
                                  newQuestion,
                                ],
                              });
                            }}
                            className="group relative"
                          >
                            <PlusIcon className="mr-2 h-4 w-4 transition-transform group-hover:scale-110" />
                            Add Question
                          </Button>
                        </div>

                        <div className="space-y-6">
                          {content.questions?.map((question, qIndex) => (
                            <Card key={qIndex} className="relative">
                              <CardHeader className="space-y-4">
                                <div className="flex items-start justify-between space-x-4">
                                  <div className="flex-1 space-y-2">
                                    <Label className="font-medium text-sm">
                                      Question {qIndex + 1}
                                    </Label>
                                    <Textarea
                                      value={question.question}
                                      onChange={(e) => {
                                        const updatedQuestions = [
                                          ...(content.questions || []),
                                        ];
                                        updatedQuestions[qIndex] = {
                                          ...question,
                                          question: e.target.value,
                                        };
                                        onUpdate({
                                          type: content.type,
                                          questions: updatedQuestions,
                                        });
                                      }}
                                      placeholder="Enter question"
                                      className="min-h-[80px] resize-none"
                                    />
                                  </div>

                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                      const updatedQuestions = [
                                        ...(content.questions || []),
                                      ];
                                      updatedQuestions.splice(qIndex, 1);
                                      onUpdate({
                                        type: content.type,
                                        questions: updatedQuestions,
                                      });
                                    }}
                                    className="h-8 w-8 p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                  >
                                    <TrashIcon className="h-4 w-4" />
                                    <span className="sr-only">
                                      Delete question
                                    </span>
                                  </Button>
                                </div>

                                <div className="space-y-4">
                                  <div className="flex items-center justify-between">
                                    <Label className="font-medium text-sm">
                                      Options
                                    </Label>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => {
                                        const updatedQuestions = [
                                          ...(content.questions || []),
                                        ];
                                        updatedQuestions[qIndex] = {
                                          ...question,
                                          options: [...question.options, ''],
                                        };
                                        onUpdate({
                                          type: content.type,
                                          questions: updatedQuestions,
                                        });
                                      }}
                                      className="h-8 px-2 text-sm"
                                      disabled={question.options.length >= 6}
                                    >
                                      Add Option
                                    </Button>
                                  </div>

                                  <div className="space-y-3">
                                    {question.options.map((option, oIndex) => (
                                      <div
                                        key={oIndex}
                                        className="flex items-center space-x-3"
                                      >
                                        <input
                                          type="radio"
                                          name={`question-${qIndex}-correct`}
                                          checked={
                                            question.correctOption === oIndex
                                          }
                                          onChange={() => {
                                            const updatedQuestions = [
                                              ...(content.questions || []),
                                            ];
                                            updatedQuestions[qIndex] = {
                                              ...question,
                                              correctOption: oIndex,
                                            };
                                            onUpdate({
                                              type: content.type,
                                              questions: updatedQuestions,
                                            });
                                          }}
                                          className="h-4 w-4 cursor-pointer"
                                        />
                                        <Input
                                          value={option}
                                          onChange={(e) => {
                                            const updatedQuestions = [
                                              ...(content.questions || []),
                                            ];
                                            const updatedOptions = [
                                              ...question.options,
                                            ];
                                            updatedOptions[oIndex] =
                                              e.target.value;
                                            updatedQuestions[qIndex] = {
                                              ...question,
                                              options: updatedOptions,
                                            };
                                            onUpdate({
                                              type: content.type,
                                              questions: updatedQuestions,
                                            });
                                          }}
                                          placeholder={`Option ${oIndex + 1}`}
                                          className="flex-1"
                                        />
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => {
                                            const updatedQuestions = [
                                              ...(content.questions || []),
                                            ];
                                            const updatedOptions = [
                                              ...question.options,
                                            ];
                                            updatedOptions.splice(oIndex, 1);
                                            updatedQuestions[qIndex] = {
                                              ...question,
                                              options: updatedOptions,
                                              correctOption:
                                                question.correctOption >= oIndex
                                                  ? question.correctOption - 1
                                                  : question.correctOption,
                                            };
                                            onUpdate({
                                              type: content.type,
                                              questions: updatedQuestions,
                                            });
                                          }}
                                          className="h-8 w-8 p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                          disabled={
                                            question.options.length <= 2
                                          }
                                        >
                                          <TrashIcon className="h-4 w-4" />
                                          <span className="sr-only">
                                            Delete option
                                          </span>
                                        </Button>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </CardHeader>
                            </Card>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {content.type === ContentType.ASSIGNMENT && (
                    <>
                      <div className="space-y-2">
                        <Label className="font-medium text-sm">
                          Instructions
                        </Label>
                        <Textarea
                          value={content.instructions || ''}
                          onChange={(e) =>
                            onUpdate({
                              type: content.type,
                              instructions: e.target.value,
                            })
                          }
                          placeholder="Enter assignment instructions"
                          className="min-h-[200px]"
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label className="font-medium text-sm">
                            Due Date
                          </Label>
                          <Input
                            type="date"
                            value={content.dueDate || ''}
                            onChange={(e) =>
                              onUpdate({
                                type: content.type,
                                dueDate: e.target.value,
                              })
                            }
                          />
                        </div>

                        <div className="space-y-2">
                          <Label className="font-medium text-sm">
                            Maximum Attempts
                          </Label>
                          <Input
                            type="number"
                            min={1}
                            value={content.maxAttempts || 1}
                            onChange={(e) =>
                              onUpdate({
                                type: content.type,
                                maxAttempts:
                                  Number.parseInt(e.target.value) || 1,
                              })
                            }
                            placeholder="Enter max attempts"
                            className="w-32"
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </CardContent>
            </CollapsibleContent>
          </Collapsible>
        </Card>
      )}
    </Draggable>
  );
}
