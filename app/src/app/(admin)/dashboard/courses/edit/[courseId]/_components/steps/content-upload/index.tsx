'use client';

import type {
  Chapter,
  Lesson,
  LessonResource,
} from '@/hooks/course-form/schema';
import type React from 'react';
import { useCallback, useEffect, useState } from 'react';
import { useCourseForm } from '../../shared/course-edit/form-context';
import { LessonContentEditor } from './components/lesson-content-editor';
import { LessonSelector } from './components/lesson-selector';
import { useVideoUploadService } from './hooks/use-video-upload-service';

/**
 * Clean, modular content upload container
 */
const ContentUploadStep: React.FC = () => {
  const { form } = useCourseForm();
  const uploadService = useVideoUploadService();

  // UI state
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [selectedChapter, setSelectedChapter] = useState<Chapter | null>(null);
  const [expandedChapters, setExpandedChapters] = useState<Set<string>>(
    new Set()
  );

  // Get curriculum data from form
  const curriculum = form.watch('curriculum');
  const chapters = curriculum?.chapters || [];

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

  // Chapter expansion toggle
  const toggleChapter = useCallback((chapterId: string) => {
    setExpandedChapters((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(chapterId)) {
        newSet.delete(chapterId);
      } else {
        newSet.add(chapterId);
      }
      return newSet;
    });
  }, []);

  // Handle lesson selection
  const handleLessonSelect = useCallback(
    (chapter: Chapter, lesson: Lesson) => {
      // Clean up inactive upload states when switching lessons
      if (lesson.id) {
        uploadService.cleanupInactiveUploads(lesson.id);
      }

      setSelectedChapter(chapter);
      setSelectedLesson(lesson);
    },
    [uploadService]
  );

  // Update form data helper
  const updateFormData = useCallback(
    (lessonId: string, updates: Partial<Lesson>) => {
      const currentData = form.getValues();
      const updatedChapters = currentData.curriculum.chapters.map(
        (chapter) => ({
          ...chapter,
          lessons: chapter.lessons.map((lesson) =>
            lesson.id === lessonId ? { ...lesson, ...updates } : lesson
          ),
        })
      );

      form.setValue('curriculum.chapters', updatedChapters, {
        shouldDirty: true,
        shouldValidate: false,
      });

      // Update selected lesson state if it's the current one
      if (selectedLesson?.id === lessonId) {
        setSelectedLesson((prev) => (prev ? { ...prev, ...updates } : null));
      }
    },
    [form, selectedLesson?.id]
  );

  // Handle video upload
  const handleVideoUpload = useCallback(
    async (file: File) => {
      if (!selectedLesson?.id) return;

      try {
        const assetId = await uploadService.startUpload(
          selectedLesson.id,
          file
        );

        // Update form with video content
        updateFormData(selectedLesson.id, {
          content: {
            contentType: 'VIDEO',
            mediaAssetId: assetId,
            processingStatus: 'PROCESSING',
          },
        });
      } catch (error) {
        // Error handling is done in the upload service
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.error('Upload failed:', error);
      }
    },
    [selectedLesson?.id, uploadService, updateFormData]
  );

  // Handle upload cancel
  const handleUploadCancel = useCallback(() => {
    if (!selectedLesson?.id) return;

    uploadService.cancelUpload(selectedLesson.id);
    updateFormData(selectedLesson.id, { content: undefined });
  }, [selectedLesson?.id, uploadService, updateFormData]);

  // Handle upload retry
  const handleUploadRetry = useCallback(() => {
    if (!selectedLesson?.id) return;
    uploadService.clearUpload(selectedLesson.id);
  }, [selectedLesson?.id, uploadService]);

  // Handle content updates
  const handleContentUpdate = useCallback(
    (content: Lesson['content']) => {
      if (!selectedLesson?.id) return;
      updateFormData(selectedLesson.id, { content });
    },
    [selectedLesson?.id, updateFormData]
  );

  // Handle resource updates
  const handleResourcesUpdate = useCallback(
    (resources: LessonResource[]) => {
      if (!selectedLesson?.id) return;
      updateFormData(selectedLesson.id, { resources });
    },
    [selectedLesson?.id, updateFormData]
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      uploadService.cleanup();
    };
  }, [uploadService]);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
      {/* Left Sidebar - Course Structure */}
      <div className="lg:col-span-1">
        <LessonSelector
          chapters={chapters}
          expandedChapters={expandedChapters}
          selectedLesson={selectedLesson}
          getUploadState={uploadService.getUploadState}
          onToggleChapter={toggleChapter}
          onSelectLesson={handleLessonSelect}
        />
      </div>

      {/* Main Content Area */}
      <div className="lg:col-span-2">
        <LessonContentEditor
          selectedChapter={selectedChapter}
          selectedLesson={selectedLesson}
          uploadState={uploadService.getUploadState(selectedLesson?.id || '')}
          onUpload={handleVideoUpload}
          onCancel={handleUploadCancel}
          onRetry={handleUploadRetry}
          onContentUpdate={handleContentUpdate}
          onResourcesUpdate={handleResourcesUpdate}
        />
      </div>
    </div>
  );
};

export default ContentUploadStep;
