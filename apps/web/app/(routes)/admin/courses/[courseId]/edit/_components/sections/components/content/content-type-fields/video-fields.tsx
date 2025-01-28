'use client';

import { Input } from '@learnify/design-system/components/ui/input';
import { Label } from '@learnify/design-system/components/ui/label';
import { type Content, ContentType } from '@learnify/types';

interface VideoFieldsProps {
  content: Content;
  onUpdate: (updates: Partial<Content>) => void;
}

export function VideoFields({ content, onUpdate }: VideoFieldsProps) {
  if (content.type !== ContentType.VIDEO) return null;

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Video ID</Label>
        <Input
          value={content.videoId || ''}
          onChange={(e) =>
            onUpdate({ type: ContentType.VIDEO, videoId: e.target.value })
          }
          placeholder="Video asset ID"
        />
      </div>

      <div className="space-y-2">
        <Label>Duration (seconds)</Label>
        <Input
          type="number"
          value={content.duration || 0}
          onChange={(e) =>
            onUpdate({
              type: ContentType.VIDEO,
              duration: Number.parseInt(e.target.value, 10),
            })
          }
          placeholder="Video duration in seconds"
        />
      </div>
    </div>
  );
}
