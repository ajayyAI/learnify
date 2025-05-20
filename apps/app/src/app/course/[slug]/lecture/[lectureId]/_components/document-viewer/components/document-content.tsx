'use client';

import { HtmlParser } from '@/components/global/html-parser';
import { cn } from '@learnify/design-system/lib/utils';
import { memo } from 'react';
import type { DocumentContentProps } from '../types';

/**
 * Document content component that renders the HTML content
 */
export const DocumentContent = memo(function DocumentContent({
  content,
  lessonTitle,
  isFullscreenActive,
  contentRef,
}: DocumentContentProps) {
  return (
    <div className="custom-scrollbar absolute inset-0 overflow-y-auto">
      <div
        className={cn(
          'mx-auto flex w-full max-w-4xl flex-col px-16 pt-12 pb-24',
          isFullscreenActive ? 'px-20 pt-16' : 'px-16 pt-12'
        )}
        ref={contentRef}
      >
        {/* Lesson Title */}
        {lessonTitle && (
          <h1 className="mb-6 font-bold text-2xl text-white">{lessonTitle}</h1>
        )}

        {/* Document Content */}
        <div
          className={cn(
            'prose prose-lg dark:prose-invert w-full max-w-none',
            'prose-headings:mt-6 prose-headings:mb-4 prose-headings:font-semibold prose-headings:text-white',
            'prose-h1:text-2xl prose-h2:text-xl prose-h3:text-lg',
            'prose-p:my-3 prose-p:text-gray-100 prose-p:leading-7',
            'prose-strong:font-medium prose-strong:text-white',
            'prose-a:text-purple-300 prose-a:no-underline hover:prose-a:underline',
            'prose-li:my-1 prose-li:text-gray-100',
            'prose-pre:rounded-md prose-pre:bg-gray-900/70 prose-pre:p-4 prose-pre:text-gray-100',
            'prose-code:rounded prose-code:bg-gray-900/50 prose-code:px-1 prose-code:py-0.5 prose-code:text-purple-300',
            'prose-img:mx-auto prose-img:rounded-lg',
            'prose-hr:border-gray-700'
          )}
        >
          <HtmlParser html={content} />
        </div>
      </div>
    </div>
  );
});
