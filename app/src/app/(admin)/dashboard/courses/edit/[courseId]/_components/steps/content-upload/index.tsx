'use client';

import type { Chapter, Lesson } from '@/hooks/course-form/schema';
import type React from 'react';
import { useCallback, useEffect, useState } from 'react';
import { useCourseForm } from '../../shared/course-edit/form-context';
import { CourseStructureSidebar } from './course-structure-sidebar';
import { LessonContentUpload } from './lesson-content-upload';

const ContentUploadStep: React.FC = () => {
  const { form } = useCourseForm();
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [selectedChapter, setSelectedChapter] = useState<Chapter | null>(null);
  const [expandedChapters, setExpandedChapters] = useState<Set<string>>(
    new Set()
  );

  // Get curriculum data from form
  const curriculum = form.watch('curriculum');
  const chapters = curriculum?.chapters || [];

  // Chapter expansion toggle
  const toggleChapter = useCallback(
    (chapterId: string) => {
      const newExpanded = new Set(expandedChapters);
      if (newExpanded.has(chapterId)) {
        newExpanded.delete(chapterId);
      } else {
        newExpanded.add(chapterId);
      }
      setExpandedChapters(newExpanded);
    },
    [expandedChapters]
  );

  // Handle lesson selection from sidebar
  const handleLessonSelect = useCallback((chapter: Chapter, lesson: Lesson) => {
    setSelectedChapter(chapter);
    setSelectedLesson(lesson);
  }, []);

  // Clear selection
  const clearSelection = useCallback(() => {
    setSelectedChapter(null);
    setSelectedLesson(null);
  }, []);

  // Auto-select first lesson if none selected
  useEffect(() => {
    if (!selectedLesson && chapters.length > 0) {
      const firstChapter = chapters[0];
      const firstLesson = firstChapter?.lessons?.[0];
      if (firstChapter && firstLesson) {
        setSelectedChapter(firstChapter);
        setSelectedLesson(firstLesson);
        setExpandedChapters(new Set([firstChapter.id || 'chapter-0']));
      }
    }
  }, [selectedLesson, chapters]);

  // Handle lesson content updates - directly update form
  const handleLessonContentUpdate = useCallback(
    (lessonId: string, content: Lesson['content'] | undefined) => {
      const currentData = form.getValues();

      // Find and update the lesson in the form data
      const updatedChapters = currentData.curriculum.chapters.map(
        (chapter) => ({
          ...chapter,
          lessons: chapter.lessons.map((lesson) =>
            lesson.id === lessonId ? { ...lesson, content } : lesson
          ),
        })
      );

      form.setValue('curriculum.chapters', updatedChapters, {
        shouldDirty: true,
        shouldValidate: false,
      });

      // Update selected lesson state if it's the one being changed
      if (selectedLesson?.id === lessonId) {
        setSelectedLesson((prev) => (prev ? { ...prev, content } : null));
      }
    },
    [form, selectedLesson?.id]
  );

  // Handle lesson resource updates - directly update form
  const handleLessonResourceUpdate = useCallback(
    (lessonId: string, resources: Lesson['resources']) => {
      const currentData = form.getValues();

      // Find and update the lesson in the form data
      const updatedChapters = currentData.curriculum.chapters.map(
        (chapter) => ({
          ...chapter,
          lessons: chapter.lessons.map((lesson) =>
            lesson.id === lessonId ? { ...lesson, resources } : lesson
          ),
        })
      );

      form.setValue('curriculum.chapters', updatedChapters, {
        shouldDirty: true,
        shouldValidate: false,
      });

      // Update selected lesson state if it's the one being changed
      if (selectedLesson?.id === lessonId) {
        setSelectedLesson((prev) => (prev ? { ...prev, resources } : null));
      }
    },
    [form, selectedLesson?.id]
  );

  // Handle video upload completion
  const handleVideoUploadComplete = useCallback(
    (lessonId: string, assetId: string) => {
      handleLessonContentUpdate(lessonId, {
        contentType: 'VIDEO',
        mediaAssetId: assetId,
        processingStatus: 'PROCESSING',
      });
    },
    [handleLessonContentUpdate]
  );

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Left Sidebar - Course Structure */}
        <div className="lg:col-span-1">
          <CourseStructureSidebar
            chapters={chapters}
            expandedChapters={expandedChapters}
            selectedLesson={selectedLesson}
            onToggleChapter={toggleChapter}
            onSelectLesson={handleLessonSelect}
          />
        </div>

        {/* Main Content Area */}
        <div className="lg:col-span-2">
          <LessonContentUpload
            selectedChapter={selectedChapter}
            selectedLesson={selectedLesson}
            onClearSelection={clearSelection}
            onLessonContentUpdate={handleLessonContentUpdate}
            onLessonResourcesUpdate={handleLessonResourceUpdate}
            onVideoUploadComplete={handleVideoUploadComplete}
          />
        </div>
      </div>
    </div>
  );
};

export default ContentUploadStep;
