'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import type { Chapter, Lesson } from '@/hooks/course-form/schema';
import { cn } from '@/lib/utils';
import { useCourseUploadContext } from '@/providers/course-upload-provider';
import {
  AlertTriangle,
  CheckCircle,
  ChevronDown,
  ChevronRight,
  Circle,
  FileText,
  Loader2,
  Play,
  Upload,
} from 'lucide-react';
import type React from 'react';
import { useCallback } from 'react';

interface LessonSelectorProps {
  chapters: Chapter[];
  expandedChapters: Set<string>;
  selectedLesson: Lesson | null;
  onToggleChapter: (chapterId: string) => void;
  onSelectLesson: (chapter: Chapter, lesson: Lesson) => void;
}

export const LessonSelector: React.FC<LessonSelectorProps> = ({
  chapters,
  expandedChapters,
  selectedLesson,
  onToggleChapter,
  onSelectLesson,
}) => {
  const { getLessonUploads } = useCourseUploadContext();
  // Get lesson status from upload state and lesson content
  const getLessonStatus = useCallback(
    (lesson: Lesson) => {
      // Priority 1: Check for active uploads
      const lessonUploads = getLessonUploads(lesson.id || '');
      const activeUpload = lessonUploads.find(
        (upload) => !['completed', 'failed'].includes(upload.status)
      );

      if (activeUpload) {
        return {
          status: activeUpload.status,
          progress: activeUpload.progress,
        };
      }

      // Priority 2: Check if lesson has content
      if (
        lesson.contentType === 'VIDEO' &&
        lesson.content?.contentType === 'VIDEO'
      ) {
        if (lesson.content.processingStatus === 'READY') {
          return { status: 'ready', progress: 100 };
        }
        if (lesson.content.processingStatus === 'PROCESSING') {
          return { status: 'processing', progress: 50 };
        }
        if (lesson.content.processingStatus === 'FAILED') {
          return { status: 'failed', progress: 0 };
        }
      }

      if (
        lesson.contentType === 'DOCUMENT' &&
        lesson.content?.contentType === 'DOCUMENT' &&
        lesson.content.body &&
        lesson.content.body.trim().length > 0
      ) {
        return { status: 'ready', progress: 100 };
      }

      // Priority 3: Empty state
      return { status: 'empty', progress: 0 };
    },
    [getLessonUploads]
  );

  // Calculate overall progress
  const totalLessons = chapters.reduce(
    (total, chapter) => total + chapter.lessons.length,
    0
  );

  const readyLessons = chapters.reduce((total, chapter) => {
    return (
      total +
      chapter.lessons.filter((lesson) => {
        const statusInfo = getLessonStatus(lesson);
        return statusInfo.status === 'ready';
      }).length
    );
  }, 0);

  const overallProgress =
    totalLessons > 0 ? (readyLessons / totalLessons) * 100 : 0;

  if (chapters.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="pt-6 pb-6">
          <div className="text-center">
            <p className="text-muted-foreground text-sm">
              No chapters found. Please add chapters in the curriculum step
              first.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Progress Overview */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Course Structure</CardTitle>
          <CardDescription>
            {readyLessons}/{totalLessons} lessons complete
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Progress value={overallProgress} className="h-2" />
            <p className="text-muted-foreground text-xs">
              {Math.round(overallProgress)}% content uploaded
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Chapters List */}
      <div className="space-y-3">
        {chapters.map((chapter, chapterIndex) => {
          const chapterId = chapter.id || `chapter-${chapterIndex}`;
          const isExpanded = expandedChapters.has(chapterId);

          return (
            <Card key={chapterId} className="overflow-hidden">
              {/* Chapter Header */}
              <Button
                type="button"
                variant="ghost"
                onClick={() => onToggleChapter(chapterId)}
                className="h-auto w-full justify-between rounded-none p-4 hover:bg-muted/50"
              >
                <div className="flex items-center space-x-3">
                  {isExpanded ? (
                    <ChevronDown size={16} className="text-muted-foreground" />
                  ) : (
                    <ChevronRight size={16} className="text-muted-foreground" />
                  )}
                  <div className="text-left">
                    <h4 className="font-medium text-sm">{chapter.title}</h4>
                    <p className="text-muted-foreground text-xs">
                      {chapter.lessons.length} lesson
                      {chapter.lessons.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
                <Badge variant="outline" className="text-xs">
                  {chapterIndex + 1}
                </Badge>
              </Button>

              {/* Lessons List */}
              {isExpanded && (
                <div className="border-t">
                  {chapter.lessons.map((lesson, lessonIndex) => {
                    const isSelected = selectedLesson?.id === lesson.id;
                    const statusInfo = getLessonStatus(lesson);

                    // Status display logic
                    let StatusIcon = Circle;
                    let iconClassName = 'text-muted-foreground';
                    let badgeVariant:
                      | 'default'
                      | 'secondary'
                      | 'destructive'
                      | 'outline' = 'outline';
                    let badgeText = 'Empty';

                    switch (statusInfo.status) {
                      case 'queued': {
                        StatusIcon = Upload;
                        iconClassName = 'text-muted-foreground';
                        badgeVariant = 'outline';
                        badgeText = 'Queued';
                        break;
                      }
                      case 'preparing': {
                        StatusIcon = Upload;
                        iconClassName = 'text-blue-600';
                        badgeVariant = 'secondary';
                        badgeText = 'Preparing';
                        break;
                      }
                      case 'uploading': {
                        StatusIcon = Loader2;
                        iconClassName = 'text-blue-600 animate-spin';
                        badgeVariant = 'secondary';
                        badgeText = `${Math.round(statusInfo.progress || 0)}%`;
                        break;
                      }
                      case 'processing': {
                        StatusIcon = Loader2;
                        iconClassName = 'text-orange-600 animate-spin';
                        badgeVariant = 'secondary';
                        badgeText = 'Processing';
                        break;
                      }
                      case 'ready': {
                        StatusIcon = CheckCircle;
                        iconClassName = 'text-green-600';
                        badgeVariant = 'default';
                        badgeText = 'Ready';
                        break;
                      }
                      case 'failed':
                      case 'error': {
                        StatusIcon = AlertTriangle;
                        iconClassName = 'text-destructive';
                        badgeVariant = 'destructive';
                        badgeText = 'Failed';
                        break;
                      }
                      default:
                        // Empty state
                        break;
                    }

                    return (
                      <Button
                        key={lesson.id || lessonIndex}
                        type="button"
                        variant="ghost"
                        onClick={() => onSelectLesson(chapter, lesson)}
                        className={cn(
                          'h-auto w-full justify-start rounded-none p-3 text-left',
                          isSelected
                            ? 'border-l-2 border-l-primary bg-primary/5 text-primary'
                            : 'hover:bg-muted/50'
                        )}
                      >
                        <div className="flex w-full items-center space-x-3">
                          {/* Lesson Type Icon */}
                          <div className="flex-shrink-0">
                            {lesson.contentType === 'VIDEO' ? (
                              <Play
                                size={14}
                                className="text-muted-foreground"
                              />
                            ) : (
                              <FileText
                                size={14}
                                className="text-muted-foreground"
                              />
                            )}
                          </div>

                          {/* Lesson Info */}
                          <div className="min-w-0 flex-1">
                            <p
                              className={cn(
                                'truncate font-medium text-sm',
                                isSelected ? 'text-primary' : 'text-foreground'
                              )}
                            >
                              {lesson.title}
                            </p>
                            <div className="mt-1 flex items-center space-x-2">
                              <Badge
                                variant={badgeVariant}
                                className="h-5 text-xs"
                              >
                                <StatusIcon
                                  size={10}
                                  className={cn('mr-1', iconClassName)}
                                />
                                {badgeText}
                              </Badge>
                              {lesson.isFreePreview && (
                                <Badge
                                  variant="outline"
                                  className="h-5 text-xs"
                                >
                                  Free
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </Button>
                    );
                  })}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
};
