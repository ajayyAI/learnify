'use client';

import { RichTextEditor } from '@/components/global/rich-text-editor';
import { ContentType } from '@/types';
import { Button } from '@learnify/design-system/components/ui/button';
import { CheckCircle2, GripVertical, X } from 'lucide-react';
import { memo, useCallback, useState } from 'react';
import type * as React from 'react';
import { SortableItem } from '../sortable-item';
import type { DocumentContentData, LessonItemProps } from '../types';

const WORDS_PER_MINUTE = 200;

const WORD_SPLIT_REGEX = /\s+/;

export const DocumentContentEditor = memo(function DocumentContentEditor({
  chapter,
  lesson,
  lessonIndex,
  onToggle,
  onUpdate,
}: LessonItemProps) {
  const getContentData = (): DocumentContentData => {
    const content = lesson.content;

    // Handle flattened format
    if (
      content &&
      typeof content === 'object' &&
      'format' in content &&
      'body' in content
    ) {
      return content as DocumentContentData;
    }

    // Default empty content
    return {
      format: 'richtext',
      body: '',
      readingTimeMinutes: 0,
      lastUpdated: new Date().toISOString(),
    };
  };

  const [content, setContent] = useState<DocumentContentData>(getContentData());
  const [error, setError] = useState<string>('');

  const calculateReadingTime = useCallback((text: string): number => {
    const wordCount = text.split(WORD_SPLIT_REGEX).length;
    return Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE));
  }, []);

  const handleSave = useCallback(() => {
    if (!content.body.trim()) {
      setError('Document content is required');
      return;
    }

    const updatedContent: DocumentContentData = {
      ...content,
      readingTimeMinutes:
        content.readingTimeMinutes || calculateReadingTime(content.body),
      lastUpdated: new Date().toISOString(),
    };

    const updatedLesson = {
      contentType: ContentType.DOCUMENT,
      content: updatedContent,
      state: 'view' as const,
    };

    onUpdate(chapter.id, lesson.id, updatedLesson);
  }, [chapter.id, content, lesson.id, onUpdate, calculateReadingTime]);

  const handleContentChange = useCallback(
    (body: string) => {
      setContent((prev: DocumentContentData) => ({ ...prev, body }));
      if (error) setError('');
    },
    [error]
  );

  const stopPropagation = (e: React.KeyboardEvent<HTMLDivElement>) => {
    e.stopPropagation();
  };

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
            <p className="mb-2 font-medium text-sm">Article Content</p>
            {/* biome-ignore lint/nursery/noStaticElementInteractions: Prevents dnd-kit activation */}
            <div onKeyDown={stopPropagation}>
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
      </div>
    </SortableItem>
  );
});
