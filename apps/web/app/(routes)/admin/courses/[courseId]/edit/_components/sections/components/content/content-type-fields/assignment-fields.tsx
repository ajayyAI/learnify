'use client';

import { FileUpload } from '@/components/upload/file-upload';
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
import type {
  AssignmentContent,
  Content,
  RubricCriterion,
  SupportedFileType,
  ValidFileExtension,
} from '@learnify/types';
import { AssetPurpose, ContentType } from '@learnify/types';
import { PlusIcon, XIcon } from 'lucide-react';
import { useCallback, useState } from 'react';

interface AssignmentFieldsProps {
  content: Content;
  onUpdate: (updates: Partial<AssignmentContent>) => void;
}

const validationRules = {
  maxSize: 100 * 1024 * 1024, // 100MB
  acceptedTypes: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ] as SupportedFileType[],
  acceptedExtensions: ['pdf', 'doc', 'docx'] as ValidFileExtension[],
};

const submissionTypes = [
  { value: 'file', label: 'File Upload' },
  { value: 'text', label: 'Text Submission' },
  { value: 'link', label: 'External Link' },
  { value: 'github', label: 'GitHub Repository' },
] as const;

type SubmissionType = (typeof submissionTypes)[number]['value'];

export function AssignmentFields({ content, onUpdate }: AssignmentFieldsProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Type guard to ensure content is AssignmentContent
  if (content.type !== ContentType.ASSIGNMENT) return null;
  const assignmentContent = content as AssignmentContent;

  // biome-ignore lint/correctness/useHookAtTopLevel: <explanation>
  const handleUploadComplete = useCallback(
    (assetId: string) => {
      try {
        setIsUploading(true);
        setUploadError(null);
        onUpdate({
          type: ContentType.ASSIGNMENT,
          attachments: [assetId],
        });
      } catch (error) {
        setUploadError(
          error instanceof Error ? error.message : 'Upload failed'
        );
      } finally {
        setIsUploading(false);
      }
    },
    [onUpdate]
  );

  // biome-ignore lint/correctness/useHookAtTopLevel: <explanation>
  const handleUploadError = useCallback((error: string) => {
    setUploadError(error);
    setIsUploading(false);
  }, []);

  const addRubricCriterion = () => {
    const newCriterion: RubricCriterion = {
      criterion: '',
      points: 0,
      description: '',
    };
    onUpdate({
      type: ContentType.ASSIGNMENT,
      rubric: [...(assignmentContent.rubric || []), newCriterion],
    });
  };

  const updateRubricCriterion = (
    index: number,
    updates: Partial<RubricCriterion>
  ) => {
    const updatedRubric = [...(assignmentContent.rubric || [])];
    updatedRubric[index] = { ...updatedRubric[index], ...updates };
    onUpdate({
      type: ContentType.ASSIGNMENT,
      rubric: updatedRubric,
    });
  };

  const removeRubricCriterion = (index: number) => {
    const updatedRubric = (assignmentContent.rubric || []).filter(
      (_, i) => i !== index
    );
    onUpdate({
      type: ContentType.ASSIGNMENT,
      rubric: updatedRubric,
    });
  };

  return (
    <Card className="p-4">
      <div className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="instructions" className="font-medium text-sm">
            Assignment Instructions
          </Label>
          <Textarea
            id="instructions"
            value={assignmentContent.instructions || ''}
            onChange={(e) =>
              onUpdate({
                type: ContentType.ASSIGNMENT,
                instructions: e.target.value,
              })
            }
            placeholder="Enter detailed instructions for the assignment"
            className="min-h-[120px] resize-none border-input bg-transparent text-sm shadow-sm focus-visible:ring-0"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="submissionType" className="font-medium text-sm">
            Submission Type
          </Label>
          <Select
            value={assignmentContent.submissionType || submissionTypes[0].value}
            onValueChange={(value: SubmissionType) =>
              onUpdate({
                type: ContentType.ASSIGNMENT,
                submissionType: value,
              })
            }
          >
            <SelectTrigger
              id="submissionType"
              className="h-9 w-[200px] border-input bg-transparent text-sm shadow-sm focus:ring-0"
            >
              <SelectValue placeholder="Select submission type" />
            </SelectTrigger>
            <SelectContent>
              {submissionTypes.map((type) => (
                <SelectItem
                  key={type.value}
                  value={type.value}
                  className="text-sm"
                >
                  {type.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="maxAttempts" className="font-medium text-sm">
              Maximum Attempts
            </Label>
            <Input
              id="maxAttempts"
              type="number"
              min="1"
              value={assignmentContent.maxAttempts || ''}
              onChange={(e) =>
                onUpdate({
                  type: ContentType.ASSIGNMENT,
                  maxAttempts: Number.parseInt(e.target.value, 10) || 1,
                })
              }
              placeholder="Enter max attempts"
              className="h-9 border-input bg-transparent text-sm shadow-sm focus-visible:ring-0"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="dueDate" className="font-medium text-sm">
              Due Date
            </Label>
            <Input
              id="dueDate"
              type="datetime-local"
              value={assignmentContent.dueDate || ''}
              onChange={(e) =>
                onUpdate({
                  type: ContentType.ASSIGNMENT,
                  dueDate: e.target.value,
                })
              }
              className="h-9 border-input bg-transparent text-sm shadow-sm focus-visible:ring-0"
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label className="font-medium text-sm">Rubric Criteria</Label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addRubricCriterion}
            >
              <PlusIcon className="mr-2 h-4 w-4" />
              Add Criterion
            </Button>
          </div>

          {(assignmentContent.rubric || []).map((criterion, index) => (
            <div
              key={index}
              className="relative space-y-4 rounded-lg border bg-muted/5 p-4"
            >
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute top-2 right-2 h-8 w-8 rounded-full hover:bg-destructive/10 hover:text-destructive"
                onClick={() => removeRubricCriterion(index)}
              >
                <XIcon className="h-4 w-4" />
              </Button>

              <div className="space-y-2">
                <Label
                  htmlFor={`criterion-${index}`}
                  className="font-medium text-sm"
                >
                  Criterion
                </Label>
                <Input
                  id={`criterion-${index}`}
                  value={criterion.criterion}
                  onChange={(e) =>
                    updateRubricCriterion(index, {
                      criterion: e.target.value,
                    })
                  }
                  placeholder="Enter criterion"
                  className="h-9 border-input bg-transparent text-sm shadow-sm focus-visible:ring-0"
                />
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor={`points-${index}`}
                  className="font-medium text-sm"
                >
                  Points
                </Label>
                <Input
                  id={`points-${index}`}
                  type="number"
                  min="0"
                  value={criterion.points}
                  onChange={(e) =>
                    updateRubricCriterion(index, {
                      points: Number.parseInt(e.target.value, 10) || 0,
                    })
                  }
                  placeholder="Enter points"
                  className="h-9 w-[200px] border-input bg-transparent text-sm shadow-sm focus-visible:ring-0"
                />
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor={`description-${index}`}
                  className="font-medium text-sm"
                >
                  Description
                </Label>
                <Textarea
                  id={`description-${index}`}
                  value={criterion.description || ''}
                  onChange={(e) =>
                    updateRubricCriterion(index, {
                      description: e.target.value,
                    })
                  }
                  placeholder="Enter description"
                  className="min-h-[80px] resize-none border-input bg-transparent text-sm shadow-sm focus-visible:ring-0"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col space-y-2">
          <Label className="font-medium text-sm">Additional Resources</Label>
          <div className="relative w-full max-w-md">
            <FileUpload
              validationRules={validationRules}
              purpose={AssetPurpose.COURSE_CHAPTER}
              type="document"
              onUploadComplete={handleUploadComplete}
              onUploadError={handleUploadError}
              disabled={isUploading}
              assetId={assignmentContent.attachments?.[0]}
            />
            {uploadError && (
              <p className="mt-2 text-destructive text-sm">{uploadError}</p>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
