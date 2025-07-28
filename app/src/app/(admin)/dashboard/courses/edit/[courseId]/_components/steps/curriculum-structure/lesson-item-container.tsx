'use client';

import type { Lesson } from '@/hooks/course-form/schema';
import type React from 'react';
import { useState } from 'react';
import { useCourseForm } from '../../shared/course-edit/form-context';
import EditLessonForm from './edit-lesson-form';
import LessonItem from './lesson-item';

interface LessonItemContainerProps {
  lesson: Lesson;
  lessonIndex: number;
  chapterIndex: number;
  onUpdate: (lessonIndex: number, data: Partial<Lesson>) => void;
  onDelete: (lessonIndex: number) => void;
  // onMove: (from: number, to: number) => void;
}

const LessonItemContainer: React.FC<LessonItemContainerProps> = ({
  lesson,
  lessonIndex,
  chapterIndex,
  onUpdate,
  onDelete,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const { form } = useCourseForm();

  // Watch the specific lesson data for reactive updates
  const lessonData =
    form.watch(`curriculum.chapters.${chapterIndex}.lessons.${lessonIndex}`) ||
    lesson;

  const handleSave = (data: Partial<Lesson>) => {
    onUpdate(lessonIndex, data);
    setIsEditing(false);
  };

  const isPublished = lessonData.status === 'PUBLISHED';

  return isEditing ? (
    <EditLessonForm
      initialValues={{
        title: lessonData.title,
        description: lessonData.description || '',
        contentType: lessonData.contentType,
        isFreePreview: lessonData.isFreePreview || false,
      }}
      isPublished={isPublished}
      onSave={handleSave}
      onCancel={() => setIsEditing(false)}
    />
  ) : (
    <LessonItem
      lesson={lessonData}
      lessonIndex={lessonIndex}
      chapterIndex={chapterIndex}
      onEdit={() => setIsEditing(true)}
      onDelete={() => onDelete(lessonIndex)}
    />
  );
};

export default LessonItemContainer;
