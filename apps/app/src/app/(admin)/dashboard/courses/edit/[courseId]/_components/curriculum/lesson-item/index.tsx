'use client';

import { memo } from 'react';
import type { LessonItemProps } from '../types';
import { LessonContent } from './lesson-content';
import { LessonDescription } from './lesson-description';
import { LessonEdit } from './lesson-edit';
import { LessonResources } from './lesson-resource';
import { LessonView } from './lesson-view';

export const LessonItem = memo(function LessonItem(props: LessonItemProps) {
  const { lesson } = props;

  if (lesson.state === 'edit') return <LessonEdit {...props} />;
  if (
    lesson.state === 'content-select' ||
    lesson.state === 'document-edit' ||
    lesson.state === 'content-edit'
  ) {
    return <LessonContent {...props} />;
  }
  if (lesson.state === 'description') return <LessonDescription {...props} />;
  if (lesson.state === 'resources') return <LessonResources {...props} />;
  return <LessonView {...props} />;
});
