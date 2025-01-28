'use client';

import { Label } from '@learnify/design-system/components/ui/label';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import { type Content, ContentType } from '@learnify/types';

interface DocumentFieldsProps {
  content: Content;
  onUpdate: (updates: Partial<Content>) => void;
}

export function DocumentFields({ content, onUpdate }: DocumentFieldsProps) {
  if (content.type !== ContentType.DOCUMENT) return null;

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Content</Label>
        <Textarea
          value={content.content || ''}
          onChange={(e) =>
            onUpdate({ type: ContentType.DOCUMENT, content: e.target.value })
          }
          placeholder="Document content"
          className="min-h-[200px] resize-none"
        />
      </div>
    </div>
  );
}
