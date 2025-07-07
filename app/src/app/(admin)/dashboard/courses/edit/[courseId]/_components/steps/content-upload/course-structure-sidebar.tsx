'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import type { Chapter, Lesson } from '@/hooks/course-form/schema';
import { cn } from '@/lib/utils';
import { ChevronDown, ChevronRight, FileText, Play } from 'lucide-react';
import type React from 'react';

interface CourseStructureSidebarProps {
  chapters: Chapter[];
  expandedChapters: Set<string>;
  selectedLesson: Lesson | null;
  onToggleChapter: (chapterId: string) => void;
  onSelectLesson: (chapter: Chapter, lesson: Lesson) => void;
}

export const CourseStructureSidebar: React.FC<CourseStructureSidebarProps> = ({
  chapters,
  expandedChapters,
  selectedLesson,
  onToggleChapter,
  onSelectLesson,
}) => {
  // Calculate overall progress stats
  const totalLessons = chapters.reduce(
    (total, chapter) => total + chapter.lessons.length,
    0
  );
  const lessonsWithContent = chapters.reduce((total, chapter) => {
    return (
      total +
      chapter.lessons.filter((lesson) => {
        if (!lesson.content) return false;

        if (lesson.contentType === 'VIDEO') {
          return (
            lesson.content.contentType === 'VIDEO' &&
            lesson.content.mediaAssetId &&
            lesson.content.processingStatus === 'READY'
          );
        }

        if (lesson.contentType === 'DOCUMENT') {
          return (
            lesson.content.contentType === 'DOCUMENT' &&
            lesson.content.body?.trim()
          );
        }

        return false;
      }).length
    );
  }, 0);
  const overallProgress =
    totalLessons > 0 ? (lessonsWithContent / totalLessons) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Course Structure Header */}
      <div className="rounded-xl border-2 bg-card/50 p-4 backdrop-blur-sm">
        <h3 className="mb-3 font-semibold text-foreground">Course Structure</h3>

        {/* Overall Progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Content Progress</span>
            <span className="font-medium text-foreground">
              {lessonsWithContent}/{totalLessons} lessons
            </span>
          </div>
          <Progress value={overallProgress} className="h-2" />
          <p className="text-muted-foreground text-xs">
            {Math.round(overallProgress)}% of lessons have content
          </p>
        </div>
      </div>

      {/* Chapters List */}
      <div className="space-y-4">
        {chapters.map((chapter, chapterIndex) => (
          <div
            key={chapter.id || chapterIndex}
            className="rounded-xl border-2 bg-card/30 backdrop-blur-sm"
          >
            {/* Chapter Header */}
            <Button
              type="button"
              variant="ghost"
              onClick={() =>
                onToggleChapter(chapter.id || `chapter-${chapterIndex}`)
              }
              className="h-auto w-full justify-between rounded-xl p-4"
            >
              <div className="flex items-center space-x-3">
                {expandedChapters.has(
                  chapter.id || `chapter-${chapterIndex}`
                ) ? (
                  <ChevronDown size={16} className="text-muted-foreground" />
                ) : (
                  <ChevronRight size={16} className="text-muted-foreground" />
                )}
                <div className="text-left">
                  <h4 className="font-medium text-foreground">
                    {chapter.title}
                  </h4>
                  <p className="text-muted-foreground text-xs">
                    {chapter.lessons.length} lesson
                    {chapter.lessons.length !== 1 ? 's' : ''}
                  </p>
                </div>
              </div>
              <Badge variant="secondary" className="text-xs">
                {chapterIndex + 1}
              </Badge>
            </Button>

            {/* Lessons List */}
            {expandedChapters.has(chapter.id || `chapter-${chapterIndex}`) && (
              <div className="border-t bg-background/20 p-2">
                {/* biome-ignore  lint/complexity/noExcessiveCognitiveComplexity: <explanation> */}
                {chapter.lessons.map((lesson, lessonIndex) => {
                  const isSelected = selectedLesson?.id === lesson.id;

                  // Determine lesson status
                  let lessonStatus: 'ready' | 'processing' | 'empty' = 'empty';
                  let statusColor = 'text-muted-foreground';

                  if (lesson.content) {
                    if (lesson.contentType === 'VIDEO') {
                      if (
                        lesson.content.contentType === 'VIDEO' &&
                        lesson.content.mediaAssetId
                      ) {
                        if (lesson.content.processingStatus === 'READY') {
                          lessonStatus = 'ready';
                          statusColor = 'text-green-600';
                        } else {
                          lessonStatus = 'processing';
                          statusColor = 'text-orange-600';
                        }
                      }
                    } else if (
                      lesson.contentType === 'DOCUMENT' &&
                      lesson.content.contentType === 'DOCUMENT' &&
                      lesson.content.body?.trim()
                    ) {
                      lessonStatus = 'ready';
                      statusColor = 'text-green-600';
                    }
                  }

                  return (
                    <Button
                      key={lesson.id || lessonIndex}
                      type="button"
                      variant="ghost"
                      onClick={() => onSelectLesson(chapter, lesson)}
                      className={cn(
                        'mb-1 h-auto w-full justify-start rounded-lg p-3',
                        isSelected
                          ? 'border border-primary/20 bg-primary/10 text-primary'
                          : 'hover:bg-background/50'
                      )}
                    >
                      <div className="flex w-full items-center space-x-3">
                        {/* Lesson Icon */}
                        <div className="flex-shrink-0">
                          {lesson.contentType === 'VIDEO' ? (
                            <Play
                              size={14}
                              className={cn('transition-colors', statusColor)}
                            />
                          ) : (
                            <FileText
                              size={14}
                              className={cn('transition-colors', statusColor)}
                            />
                          )}
                        </div>

                        {/* Lesson Info */}
                        <div className="min-w-0 flex-1 text-left">
                          <p
                            className={cn(
                              'truncate font-medium text-sm',
                              isSelected ? 'text-primary' : 'text-foreground'
                            )}
                          >
                            {lesson.title}
                          </p>
                          <div className="flex items-center space-x-2">
                            <Badge
                              variant={
                                lessonStatus === 'ready'
                                  ? 'default'
                                  : lessonStatus === 'processing'
                                    ? 'destructive'
                                    : 'secondary'
                              }
                              className="text-xs"
                            >
                              {lessonStatus === 'ready'
                                ? 'Ready'
                                : lessonStatus === 'processing'
                                  ? 'Processing'
                                  : 'Empty'}
                            </Badge>
                            {lesson.isFreePreview && (
                              <Badge variant="outline" className="text-xs">
                                Free
                              </Badge>
                            )}
                          </div>
                        </div>

                        {/* Lesson Number */}
                        <div className="flex-shrink-0">
                          <span className="text-muted-foreground text-xs">
                            {lessonIndex + 1}
                          </span>
                        </div>
                      </div>
                    </Button>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Empty State */}
      {chapters.length === 0 && (
        <div className="rounded-xl border-2 border-dashed bg-card/30 p-8 text-center backdrop-blur-sm">
          <p className="text-muted-foreground">
            No chapters found. Please add chapters in the curriculum step first.
          </p>
        </div>
      )}
    </div>
  );
};
