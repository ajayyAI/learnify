'use client';

import { Label } from '@learnify/design-system/components/ui/label';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import { type Content, ContentType } from '@learnify/types';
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
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Description</Label>
        <Textarea
          value={content.description || ''}
          onChange={(e) =>
            onUpdate({ type: content.type, description: e.target.value })
          }
          placeholder="Content description"
          className="min-h-[100px] resize-none"
        />
      </div>

      {content.type === ContentType.VIDEO && (
        <VideoFields content={content} onUpdate={onUpdate} />
      )}

      {content.type === ContentType.DOCUMENT && (
        <DocumentFields content={content} onUpdate={onUpdate} />
      )}

      {content.type === ContentType.QUIZ && (
        <QuizFields content={content} onUpdate={onUpdate} />
      )}

      {content.type === ContentType.ASSIGNMENT && (
        <AssignmentFields content={content} onUpdate={onUpdate} />
      )}
    </div>
  );
}
