'use client';

import type { Chapter, Lesson, LessonResource } from '@/hooks/course-form/schema';
import { useUnifiedUpload } from '@/hooks/upload/use-unified-upload';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useCourseForm } from '../../shared/course-edit/form-context';
import { LessonContentEditor } from './components/lesson-content-editor';
import { LessonSelector } from './components/lesson-selector';

/**
 * Unified content upload component
 * Features:
 * - Unified upload service for videos and resources
 * - Background uploads with proper progress tracking
 * - Clean modal behavior
 * - Proper lesson switching support
 */
export function ContentUpload() {
  const { form } = useCourseForm();
  const uploadService = useUnifiedUpload();

  // UI state
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [selectedChapter, setSelectedChapter] = useState<Chapter | null>(null);
  const [expandedChapters, setExpandedChapters] = useState<Set<string>>(new Set());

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
  const handleLessonSelect = useCallback((chapter: Chapter, lesson: Lesson) => {
    // Clean up inactive uploads when switching lessons
    if (lesson.id) {
      uploadService.cleanupLessonUploads(lesson.id);
    }

    setSelectedChapter(chapter);
    setSelectedLesson(lesson);
  }, [uploadService]);

  // Update form data helper
  const updateFormData = useCallback((lessonId: string, updates: Partial<Lesson>) => {
    const currentData = form.getValues();
    const updatedChapters = currentData.curriculum.chapters.map((chapter) => ({
      ...chapter,
      lessons: chapter.lessons.map((lesson) =>
        lesson.id === lessonId ? { ...lesson, ...updates } : lesson
      ),
    }));

    form.setValue('curriculum.chapters', updatedChapters, {
      shouldDirty: true,
      shouldValidate: false,
    });

    // Update selected lesson state if it's the current one
    if (selectedLesson?.id === lessonId) {
      setSelectedLesson((prev) => (prev ? { ...prev, ...updates } : null));
    }
  }, [form, selectedLesson?.id]);

  // Handle content updates
  const handleContentUpdate = useCallback((content: Lesson['content']) => {
    if (!selectedLesson?.id) return;
    updateFormData(selectedLesson.id, { content });
  }, [selectedLesson?.id, updateFormData]);

  // Handle resource updates
  const handleResourcesUpdate = useCallback((resources: LessonResource[]) => {
    if (!selectedLesson?.id) return;
    updateFormData(selectedLesson.id, { resources });
  }, [selectedLesson?.id, updateFormData]);

  // Get upload state for lesson selector
  const getUploadState = useCallback((lessonId: string) => {
    // For now, we'll use a simple mapping - this could be enhanced to track multiple uploads per lesson
    const lesson = chapters.flatMap(c => c.lessons).find(l => l.id === lessonId);
    if (!lesson) {
      return { status: 'idle' as const, progress: 0 };
    }

    // Check if lesson has resources with upload IDs
    const uploadingResources = lesson.resources?.filter(r => r._uploadId);
    if (uploadingResources?.length > 0) {
      const uploadStates = uploadingResources.map(r => uploadService.getUploadState(r._uploadId!));
      const activeUploads = uploadStates.filter(s => s.status !== 'idle');
      
      if (activeUploads.length > 0) {
        // Return the most progressed upload state, converting status to match VideoUploadState
        const mostProgressed = activeUploads.reduce((max, current) => 
          current.progress > max.progress ? current : max
        );
        
        // Convert status to match VideoUploadState
        const convertedStatus = mostProgressed.status === 'ready' ? 'success' : 
                               mostProgressed.status === 'failed' ? 'error' : 
                               mostProgressed.status;
        
        return {
          status: convertedStatus as 'idle' | 'preparing' | 'uploading' | 'processing' | 'success' | 'error',
          progress: mostProgressed.progress,
          error: mostProgressed.error,
        };
      }
    }

    return { status: 'idle' as const, progress: 0 };
  }, [chapters, uploadService]);

  // Cleanup on unmount - using a ref to avoid dependency issues
  const uploadServiceRef = useRef(uploadService);
  useEffect(() => {
    uploadServiceRef.current = uploadService;
  }, [uploadService]);

  useEffect(() => {
    return () => {
      uploadServiceRef.current.cleanup();
    };
  }, []);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
      {/* Left Sidebar - Course Structure */}
      <div className="lg:col-span-1">
        <LessonSelector
          chapters={chapters}
          expandedChapters={expandedChapters}
          selectedLesson={selectedLesson}
          getUploadState={getUploadState}
          onToggleChapter={toggleChapter}
          onSelectLesson={handleLessonSelect}
        />
      </div>

      {/* Main Content Area */}
      <div className="lg:col-span-2">
        <LessonContentEditor
          selectedChapter={selectedChapter}
          selectedLesson={selectedLesson}
          onContentUpdate={handleContentUpdate}
          onResourcesUpdate={handleResourcesUpdate}
        />
      </div>
    </div>
  );
} 