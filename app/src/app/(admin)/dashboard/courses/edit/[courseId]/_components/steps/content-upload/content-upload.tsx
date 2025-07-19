'use client';

import type {
  Chapter,
  Lesson,
  LessonResource,
} from '@/hooks/course-form/schema';
import { useCallback, useEffect, useState } from 'react';
import { useCourseForm } from '../../shared/course-edit/form-context';
import { LessonContentEditor, LessonSelector } from './components';
import { useContentRefresh } from './hooks';

/**
 * Unified content upload component
 * Features:
 * - Unified upload service for videos and resources
 * - Background uploads with proper progress tracking
 * - Clean modal behavior
 * - Proper lesson switching support
 */
export function ContentUpload() {
  const { form, courseId } = useCourseForm();

  // UI state
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [selectedChapter, setSelectedChapter] = useState<Chapter | null>(null);
  const [expandedChapters, setExpandedChapters] = useState<Set<string>>(
    new Set()
  );

  // Get curriculum data - use a controlled approach to avoid loops
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);

  // Content refresh functionality
  const { refreshContent, isRefreshing } = useContentRefresh({
    courseId,
    form,
    onChaptersUpdate: (updatedChapters) => {
      setChapters(updatedChapters);

      // Update selected lesson if it exists in the updated data
      if (selectedLesson?.id) {
        const updatedLesson = updatedChapters
          .flatMap((ch) => ch.lessons)
          .find((lesson) => lesson.id === selectedLesson.id);

        if (updatedLesson) {
          setSelectedLesson(updatedLesson);

          // Also update selected chapter
          const updatedChapter = updatedChapters.find((ch) =>
            ch.lessons.some((lesson) => lesson.id === selectedLesson.id)
          );
          if (updatedChapter) {
            setSelectedChapter(updatedChapter);
          }
        }
      }
    },
  });

  // Initialize chapters and keep them updated
  useEffect(() => {
    const curriculum = form.getValues('curriculum');
    const currentChapters = curriculum?.chapters || [];
    setChapters(currentChapters);

    // Auto-select first lesson only on initial load
    if (!isInitialized && !selectedLesson && currentChapters.length > 0) {
      const firstChapter = currentChapters[0];
      const firstLesson = firstChapter?.lessons?.[0];
      if (firstChapter && firstLesson) {
        setSelectedChapter(firstChapter);
        setSelectedLesson(firstLesson);
        setExpandedChapters(new Set([firstChapter.id || 'chapter-0']));
      }
      setIsInitialized(true);
    }
  }, [isInitialized, selectedLesson]); // Update when form changes but avoid loops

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
    setSelectedChapter(chapter);
    setSelectedLesson(lesson);
  }, []);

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

      // Update local chapters state to reflect changes
      setChapters(updatedChapters);

      // Update selected lesson state if it's the current one
      if (selectedLesson?.id === lessonId) {
        setSelectedLesson((prev) => (prev ? { ...prev, ...updates } : null));
      }
    },
    [form, selectedLesson?.id]
  );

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

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
      {/* Left Sidebar - Course Structure */}
      <div className="lg:col-span-1">
        <LessonSelector
          chapters={chapters}
          expandedChapters={expandedChapters}
          selectedLesson={selectedLesson}
          onToggleChapter={toggleChapter}
          onSelectLesson={handleLessonSelect}
          onRefresh={refreshContent}
          isRefreshing={isRefreshing}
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
