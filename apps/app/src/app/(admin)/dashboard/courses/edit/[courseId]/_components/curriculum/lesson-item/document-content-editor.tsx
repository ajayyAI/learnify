'use client';

import { RichTextEditor } from '@/components/global/rich-text-editor';
import { ContentType } from '@/types';
import { Button } from '@learnify/design-system/components/ui/button';
import { CheckCircle2, GripVertical, X } from 'lucide-react';
import { memo, useCallback, useState } from 'react';
import { SortableItem } from '../sortable-item';
import type {
  DocumentContent,
  DocumentContentData,
  LessonItemProps,
} from '../types';

// Word count per minute for reading time calculation
const WORDS_PER_MINUTE = 200;

// Regular expression for splitting text into words
const WORD_SPLIT_REGEX = /\s+/;

/**
 * Component for editing document (article) content
 */
export const DocumentContentEditor = memo(function DocumentContentEditor({
  chapter,
  lesson,
  lessonIndex,
  onToggle,
  onUpdate,
}: LessonItemProps) {
  // Initialize content state from existing lesson content or default values
  const [content, setContent] = useState<DocumentContentData>({
    format: 'richtext',
    body: (lesson.content as DocumentContent | undefined)?.data?.body || '',
    readingTimeMinutes:
      (lesson.content as DocumentContent | undefined)?.data
        ?.readingTimeMinutes || 0,
    author: (lesson.content as DocumentContent | undefined)?.data?.author || '',
    lastUpdated:
      (lesson.content as DocumentContent | undefined)?.data?.lastUpdated ||
      new Date().toISOString(),
    showTableOfContents:
      (lesson.content as DocumentContent | undefined)?.data
        ?.showTableOfContents || false,
    resources:
      (lesson.content as DocumentContent | undefined)?.data?.resources || [],
  });

  const [error, setError] = useState<string>('');

  /**
   * Calculate reading time based on word count
   * @param text Document content
   * @returns Estimated reading time in minutes
   */
  const calculateReadingTime = useCallback((text: string): number => {
    const wordCount = text.split(WORD_SPLIT_REGEX).length;
    return Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE));
  }, []);

  /**
   * Handle save document content
   */
  const handleSave = useCallback(() => {
    if (!content.body.trim()) {
      setError('Document content is required');
      return;
    }

    const documentContent = {
      contentType: ContentType.DOCUMENT,
      content: {
        contentType: ContentType.DOCUMENT,
        data: {
          ...content,
          // Calculate estimated reading time if not provided
          readingTimeMinutes:
            content.readingTimeMinutes || calculateReadingTime(content.body),
          lastUpdated: new Date().toISOString(),
        },
      },
      state: 'view' as const,
    };

    onUpdate(chapter.id, lesson.id, documentContent);
  }, [chapter.id, content, lesson.id, onUpdate, calculateReadingTime]);

  /**
   * Handle content body changes
   */
  const handleContentChange = useCallback(
    (body: string) => {
      setContent((prev) => ({ ...prev, body }));
      if (error) setError('');
    },
    [error]
  );

  return (
    <SortableItem id={`lesson-${lesson.id}`}>
      <div className="my-2 overflow-hidden rounded-md border bg-background">
        <div className="flex items-center justify-between p-2">
          <div className="flex items-center">
            <div
              className="mr-1 flex cursor-move items-center"
              aria-label="Drag to reorder"
            >
              <GripVertical size={16} className="text-muted-foreground" />
            </div>
            <CheckCircle2 size={16} className="mr-2 text-muted-foreground" />
            <span className="font-medium text-sm">{`Lesson ${lessonIndex + 1}: `}</span>
            <span className="ml-1 text-sm">{lesson.title}</span>
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="sm"
              className="border border-white/10"
              onClick={() => onToggle(chapter.id, lesson.id)}
            >
              <X size={16} className="mr-1" /> Cancel
            </Button>
            <Button variant="default" size="sm" onClick={handleSave}>
              Save
            </Button>
          </div>
        </div>
        <div className="border-t p-3">
          <div className="mb-3">
            <p className="mb-2 font-medium text-sm">Document Content</p>
            <RichTextEditor
              value={content.body}
              onChange={handleContentChange}
              error={error}
              mode="full"
              placeholder="Enter your article content here..."
            />
          </div>
        </div>
      </div>
    </SortableItem>
  );
});
