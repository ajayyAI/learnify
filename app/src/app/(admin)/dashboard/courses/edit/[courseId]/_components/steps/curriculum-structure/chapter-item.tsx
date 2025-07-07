'use client';

import type { Chapter, Lesson } from '@/hooks/course-form/schema';
import { arrayMove } from '@dnd-kit/sortable';
import type React from 'react';
import { useCallback, useState } from 'react';
import { useFieldArray } from 'react-hook-form';
import { useCourseForm } from '../../shared/course-edit/form-context';
import ChapterCard from './chapter-card';
import EditChapterForm from './edit-chapter-form';

interface ChapterItemProps {
  chapter: Chapter;
  chapterIndex: number;
  onDelete: () => void;
}

const ChapterItem: React.FC<ChapterItemProps> = ({
  chapter,
  chapterIndex,
  onDelete,
}) => {
  const { form } = useCourseForm();
  const [isEditing, setIsEditing] = useState(() =>
    chapter.id?.startsWith('new-chapter-')
  );
  const [isExpanded, setIsExpanded] = useState(true);

  const {
    fields: lessonFields,
    append: appendLesson,
    remove: removeLesson,
    update: updateLesson,
  } = useFieldArray({
    control: form.control,
    name: `curriculum.chapters.${chapterIndex}.lessons`,
    keyName: 'formId',
  });

  const chapterData = form.watch(`curriculum.chapters.${chapterIndex}`);

  const handleUpdateChapter = useCallback(
    (data: {
      title: string;
      description: string;
    }) => {
      form.setValue(`curriculum.chapters.${chapterIndex}.title`, data.title, {
        shouldValidate: true,
        shouldDirty: true,
      });
      form.setValue(
        `curriculum.chapters.${chapterIndex}.description`,
        data.description,
        { shouldValidate: true, shouldDirty: true }
      );
      setIsEditing(false);
    },
    [form, chapterIndex]
  );

  const handleAddLesson = useCallback(
    (lessonData: Partial<Lesson>) => {
      const newLesson: Lesson = {
        id: `lesson-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        title: lessonData.title || 'New Lesson',
        description: lessonData.description || '',
        contentType: lessonData.contentType || 'VIDEO',
        isFreePreview: lessonData.isFreePreview || false,
        order: lessonFields.length + 1,
        resources: [],
        duration: undefined,
        content: undefined,
      };
      appendLesson(newLesson);
    },
    [appendLesson, lessonFields.length]
  );

  const handleUpdateLesson = useCallback(
    (lessonIndex: number, updates: Partial<Lesson>) => {
      const currentLesson = lessonFields[lessonIndex];
      const updatedLesson = { ...currentLesson, ...updates };
      updateLesson(lessonIndex, updatedLesson);
    },
    [lessonFields, updateLesson]
  );

  const handleDeleteLesson = useCallback(
    (lessonIndex: number) => {
      removeLesson(lessonIndex);
    },
    [removeLesson]
  );

  const handleMoveLesson = useCallback(
    (_chapterIndex: number, from: number, to: number) => {
      const currentLessons = [...lessonFields];
      const reorderedLessons = arrayMove(currentLessons, from, to);

      // Update the form with reordered lessons
      reorderedLessons.forEach((lesson, index) => {
        const updatedLesson = { ...lesson, order: index + 1 };
        updateLesson(index, updatedLesson);
      });
    },
    [lessonFields, updateLesson]
  );

  return (
    <div>
      {isEditing ? (
        <EditChapterForm
          initialTitle={chapterData?.title || ''}
          initialDescription={chapterData?.description || ''}
          onSave={handleUpdateChapter}
          onCancel={() => setIsEditing(false)}
        />
      ) : (
        <ChapterCard
          chapter={chapterData || chapter}
          chapterIndex={chapterIndex}
          onDelete={onDelete}
          isExpanded={isExpanded}
          onToggle={() => setIsExpanded(!isExpanded)}
          onEdit={() => setIsEditing(true)}
          onAddLesson={handleAddLesson}
          onUpdateLesson={handleUpdateLesson}
          onDeleteLesson={handleDeleteLesson}
          onMoveLesson={handleMoveLesson}
          lessons={lessonFields}
        />
      )}
    </div>
  );
};

export default ChapterItem;
