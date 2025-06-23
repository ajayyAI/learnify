'use client';

import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  File as FileIcon,
  Loader2,
  Unlock,
  Video,
} from 'lucide-react';
import type React from 'react';
import type { Chapter, Lesson } from '../../schema';
import FormSection from '../../shared/form-section';

interface CourseStructureSidebarProps {
  chapters: Chapter[];
  lessonContents: Record<string, File | string>;
  expandedChapters: Set<string>;
  selectedLesson: Lesson | null;
  uploadProgress: Record<string, number>;
  onToggleChapter: (chapterId: string) => void;
  onSelectLesson: (chapter: Chapter, lesson: Lesson) => void;
}

// Helper to format file size
const formatFileSize = (bytes: number) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
};

export const CourseStructureSidebar: React.FC<CourseStructureSidebarProps> = ({
  chapters,
  lessonContents,
  expandedChapters,
  selectedLesson,
  uploadProgress,
  onToggleChapter,
  onSelectLesson,
}) => {
  // Get all video lessons for progress calculation
  const allVideoLessons = chapters.flatMap((chapter) =>
    chapter.lessons.filter((lesson) => lesson.contentType === 'VIDEO')
  );

  // Calculate upload progress
  const getTotalUploadedContent = () => {
    const total = allVideoLessons.length;
    const uploaded = allVideoLessons.filter((lesson) => {
      const lessonId = lesson.id || `lesson-${allVideoLessons.indexOf(lesson)}`;
      return lessonContents[lessonId];
    }).length;
    return { total, uploaded };
  };

  const getUploadProgress = () => {
    const { total, uploaded } = getTotalUploadedContent();
    return total > 0 ? Math.round((uploaded / total) * 100) : 0;
  };

  return (
    <FormSection
      title="Course Structure"
      description="Select a lesson to upload content"
      icon={<BookOpen size={20} />}
      className="sticky top-20 rounded-xl border-2 bg-card/50 backdrop-blur-sm"
    >
      {/* Upload Progress */}
      <div className="rounded-xl border-2 bg-background/30 p-4 backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground text-sm">Upload Progress</span>
          <span className="font-medium text-foreground text-sm">
            {getUploadProgress()}%
          </span>
        </div>
        <Progress value={getUploadProgress()} className="mt-2" />
        <div className="mt-1 text-muted-foreground text-xs">
          {getTotalUploadedContent().uploaded} of{' '}
          {getTotalUploadedContent().total} video lessons uploaded
        </div>
      </div>

      {/* Chapters List */}
      <div className="space-y-3">
        {chapters.map((chapter, chapterIndex) => {
          const chapterId = chapter.id || `chapter-${chapterIndex}`;
          return (
            <div
              key={chapterId}
              className="overflow-hidden rounded-xl border-2 bg-background/30 backdrop-blur-sm"
            >
              <button
                type="button"
                onClick={() => onToggleChapter(chapterId)}
                className="flex w-full items-center justify-between p-3 transition-all duration-200 hover:bg-background/50"
              >
                <span className="font-medium text-foreground">
                  {chapter.title}
                </span>
                {expandedChapters.has(chapterId) ? (
                  <ChevronDown size={16} className="text-muted-foreground" />
                ) : (
                  <ChevronRight size={16} className="text-muted-foreground" />
                )}
              </button>

              {expandedChapters.has(chapterId) && (
                <div className="divide-y divide-border/50">
                  {chapter.lessons.map((lesson, lessonIndex) => {
                    const lessonId =
                      lesson.id || `lesson-${chapterIndex}-${lessonIndex}`;
                    const isSelected = selectedLesson?.id === lesson.id;
                    const isUploaded =
                      lesson.contentType === 'DOCUMENT'
                        ? !!lessonContents[lessonId] &&
                          typeof lessonContents[lessonId] === 'string' &&
                          lessonContents[lessonId].trim() !== ''
                        : !!lessonContents[lessonId];
                    const isUploading = uploadProgress[lessonId] !== undefined;

                    return (
                      <button
                        key={lessonId}
                        type="button"
                        onClick={() => onSelectLesson(chapter, lesson)}
                        className={cn(
                          'flex w-full items-start p-3 transition-all duration-200 hover:bg-background/50',
                          isSelected && 'bg-primary/10 hover:bg-primary/15'
                        )}
                      >
                        <div className="mt-1 mr-3">
                          {isUploaded ? (
                            <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary">
                              <Check
                                size={12}
                                className="text-primary-foreground"
                              />
                            </div>
                          ) : isUploading ? (
                            <div className="flex h-5 w-5 items-center justify-center">
                              <Loader2
                                size={12}
                                className="animate-spin text-primary"
                              />
                            </div>
                          ) : (
                            <div className="flex h-5 w-5 items-center justify-center rounded border border-border">
                              {lesson.contentType === 'VIDEO' ? (
                                <Video
                                  size={12}
                                  className="text-muted-foreground"
                                />
                              ) : (
                                <FileIcon
                                  size={12}
                                  className="text-muted-foreground"
                                />
                              )}
                            </div>
                          )}
                        </div>
                        <div className="flex-1 text-left">
                          <div className="font-medium text-foreground text-sm">
                            {lesson.title}
                          </div>
                          <div className="mt-1 text-muted-foreground text-xs">
                            {lesson.contentType === 'VIDEO'
                              ? 'Video'
                              : 'Article'}
                            {lesson.duration && ` • ${lesson.duration}`}
                            {isUploaded &&
                              lesson.contentType === 'VIDEO' &&
                              lessonContents[lessonId] &&
                              typeof lessonContents[lessonId] === 'object' &&
                              ` • ${formatFileSize((lessonContents[lessonId] as File).size || 0)}`}
                          </div>
                          {lesson.isFreePreview && (
                            <Badge variant="secondary" className="mt-1 text-xs">
                              <Unlock size={10} className="mr-1" />
                              Free Preview
                            </Badge>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {chapters.length === 0 && (
          <div className="rounded-xl border-2 border-dashed bg-background/20 p-4 text-center backdrop-blur-sm">
            <p className="text-muted-foreground text-sm">
              No chapters found. Add some in the 'Curriculum' step.
            </p>
          </div>
        )}
      </div>
    </FormSection>
  );
};
