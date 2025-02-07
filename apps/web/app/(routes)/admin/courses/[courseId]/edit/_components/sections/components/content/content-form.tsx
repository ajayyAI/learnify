'use client';

import { Badge } from '@learnify/design-system/components/ui/badge';
import { Label } from '@learnify/design-system/components/ui/label';
import { Switch } from '@learnify/design-system/components/ui/switch';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@learnify/design-system/components/ui/tooltip';
import type {
  Content,
  QuizContentFields,
  VideoContentFields,
} from '@learnify/types';
import { ContentType } from '@learnify/types';
import { EyeIcon, Lock, LockOpen } from 'lucide-react';
import { AssignmentFields } from './content-type-fields/assignment-fields';
import { DocumentFields } from './content-type-fields/document-fields';
import { QuizFields } from './content-type-fields/quiz-fields';
import { VideoFields } from './content-type-fields/video-fields';

interface ContentFormProps {
  content: Content;
  onUpdate: (updates: Partial<Content>) => void;
}

export function ContentForm({ content, onUpdate }: ContentFormProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex items-center gap-2">
                <Switch
                  checked={content.isPreview}
                  onCheckedChange={(value) => {
                    onUpdate({ isPreview: value });
                  }}
                />
                <Badge
                  variant={content.isPreview ? 'default' : 'outline'}
                  className="h-6 px-2 text-xs"
                >
                  <EyeIcon className="mr-1 h-3 w-3" />
                  Preview
                </Badge>
              </div>
            </TooltipTrigger>
            <TooltipContent side="top" align="start">
              <p className="text-sm">
                {content.isPreview
                  ? 'Preview enabled – Content visible to non‑enrolled users'
                  : 'Preview disabled – Content hidden from non‑enrolled users'}
              </p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex items-center gap-2">
                <Switch
                  disabled
                  checked={content.isFree}
                  onCheckedChange={(value) => {
                    onUpdate({ isFree: value });
                  }}
                />
                <Badge
                  variant={content.isFree ? 'default' : 'outline'}
                  className="h-6 px-2 text-xs"
                >
                  {content.isFree ? (
                    <LockOpen className="mr-1 h-3 w-3" />
                  ) : (
                    <Lock className="mr-1 h-3 w-3" />
                  )}
                  {content.isFree ? 'Free' : 'Premium'}
                </Badge>
              </div>
            </TooltipTrigger>
            <TooltipContent side="top" align="start">
              <p className="text-sm">
                {content.isFree
                  ? 'Free content – Available to all users'
                  : 'Premium content – Only for enrolled users'}
              </p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description" className="font-medium text-sm">
          Description
        </Label>
        <Textarea
          id="description"
          value={content.description || undefined}
          onChange={(e) => onUpdate({ description: e.target.value })}
          placeholder="Enter lecture description"
          className="min-h-[100px] resize-none border-input bg-transparent text-sm shadow-sm focus-visible:ring-0"
        />
      </div>

      <div className="space-y-4 border-t pt-4">
        {content.type === ContentType.VIDEO && (
          <VideoFields
            content={content}
            onUpdate={
              onUpdate as (updates: Partial<VideoContentFields>) => void
            }
          />
        )}
        {content.type === ContentType.DOCUMENT && (
          <DocumentFields content={content} onUpdate={onUpdate} />
        )}
        {content.type === ContentType.QUIZ && (
          <QuizFields
            content={content}
            onUpdate={onUpdate as (updates: Partial<QuizContentFields>) => void}
          />
        )}
        {content.type === ContentType.ASSIGNMENT && (
          <AssignmentFields content={content} onUpdate={onUpdate} />
        )}
      </div>
    </div>
  );
}
