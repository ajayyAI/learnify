'use client';

import type React from 'react';
import { useState } from 'react';
import type { Chapter, Lesson } from '../../schema';
import { useCourseForm } from '../../shared/course-edit/form-context';
import { CourseStructureSidebar } from './course-structure-sidebar';
import { LessonContentUpload } from './lesson-content-upload';

const ContentUploadStep: React.FC = () => {
  const { form } = useCourseForm();

  const [dragActive, setDragActive] = useState(false);
  const [expandedChapters, setExpandedChapters] = useState<Set<string>>(
    new Set()
  );
  const [selectedChapter, setSelectedChapter] = useState<Chapter | null>(null);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>(
    {}
  );

  const curriculum = form.watch('curriculum');
  const chapters = curriculum?.chapters || [];
  const lessonContents = form.watch('content.lessonContents') || {};

  // Chapter expansion toggle
  const toggleChapter = (chapterId: string) => {
    const newExpanded = new Set(expandedChapters);
    if (newExpanded.has(chapterId)) {
      newExpanded.delete(chapterId);
    } else {
      newExpanded.add(chapterId);
    }
    setExpandedChapters(newExpanded);
  };

  // Lesson selection
  const selectLesson = (chapter: Chapter, lesson: Lesson) => {
    setSelectedChapter(chapter);
    setSelectedLesson(lesson);
  };

  // Clear selection
  const clearSelection = () => {
    setSelectedChapter(null);
    setSelectedLesson(null);
  };

  // Drag and drop handlers
  const handleFileDrop = (
    e: React.DragEvent<HTMLDivElement>,
    field: { value: File | null; onChange: (value: File | null) => void },
    multiple = false
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      if (multiple) {
        // For multiple files, we need to handle differently
        const newFiles = Array.from(e.dataTransfer.files);
        const currentFiles = field.value ? [field.value] : [];
        field.onChange(newFiles[0]); // For now, just take the first file
      } else {
        field.onChange(e.dataTransfer.files[0]);
      }
    }
  };

  const handleDrag = (e: React.DragEvent<HTMLDivElement>, active: boolean) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(active);
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Left Sidebar - Course Structure */}
        <div className="lg:col-span-1">
          <CourseStructureSidebar
            chapters={chapters}
            lessonContents={lessonContents}
            expandedChapters={expandedChapters}
            selectedLesson={selectedLesson}
            uploadProgress={uploadProgress}
            onToggleChapter={toggleChapter}
            onSelectLesson={selectLesson}
          />
        </div>

        {/* Main Content Area */}
        <div className="lg:col-span-2">
          <LessonContentUpload
            control={form.control as any}
            selectedChapter={selectedChapter}
            selectedLesson={selectedLesson}
            uploadProgress={uploadProgress}
            dragActive={dragActive}
            onClearSelection={clearSelection}
            onDrag={handleDrag}
            onFileDrop={handleFileDrop}
          />
        </div>
      </div>
    </div>
  );
};

export default ContentUploadStep;
