'use client';

import { RichTextEditor } from '@/components/global/rich-text-editor';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { Lesson } from '@/hooks/course-form/schema';
import { ContentType } from '@/types';
import type React from 'react';
import { useCallback } from 'react';

interface DocumentEditorProps {
  lesson: Lesson;
  onContentUpdate: (content: Lesson['content']) => void;
}

export const DocumentEditor: React.FC<DocumentEditorProps> = ({
  lesson,
  onContentUpdate,
}) => {
  const handleContentChange = useCallback(
    (content: string) => {
      const updated = {
        contentType: ContentType.DOCUMENT,
        body: content,
        format: 'html',
      } as const;
      onContentUpdate(updated);
    },
    [onContentUpdate]
  );

  const currentContent =
    lesson.content?.contentType === 'DOCUMENT' ? lesson.content.body || '' : '';

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Article Content</CardTitle>
        <CardDescription>
          Create rich text content with formatting, images, and links
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="[&_.rich-text-editor-content-wrapper]:max-h-96 [&_.rich-text-editor-content-wrapper]:overflow-y-auto">
          <RichTextEditor
            value={currentContent}
            onChange={handleContentChange}
            placeholder="Write your lesson content here..."
            mode="full"
          />
        </div>
      </CardContent>
    </Card>
  );
};
