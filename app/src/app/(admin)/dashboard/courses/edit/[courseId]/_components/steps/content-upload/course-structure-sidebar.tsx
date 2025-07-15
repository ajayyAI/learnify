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

interface LessonUploadState {
  status:
    | 'idle'
    | 'preparing'
    | 'uploading'
    | 'processing'
    | 'success'
    | 'error';
  progress: number;
  assetId?: string;
  error?: string;
  fileName?: string;
}

interface UploadManager {
  lessonUploads: Map<string, LessonUploadState>;
  getUploadState: (lessonId: string) => LessonUploadState;
}

interface CourseStructureSidebarProps {
  chapters: Chapter[];
  expandedChapters: Set<string>;
  selectedLesson: Lesson | null;
  uploadManager: UploadManager;
  onToggleChapter: (chapterId: string) => void;
  onSelectLesson: (chapter: Chapter, lesson: Lesson) => void;
}

export const CourseStructureSidebar: React.FC<CourseStructureSidebarProps> = ({
  chapters,
  expandedChapters,
  selectedLesson,
  uploadManager,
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
      // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
      chapter.lessons.filter((lesson) => {
        // Check upload state first
        const uploadState = uploadManager.getUploadState(lesson.id || '');
        if (
          uploadState.status === 'success' ||
          uploadState.status === 'processing'
        ) {
          return true;
        }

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
    <div className="space-y-4">
      {/* Course Structure Header */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Course Structure</CardTitle>
          <CardDescription>
            {lessonsWithContent}/{totalLessons} lessons complete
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
        {chapters.map((chapter, chapterIndex) => (
          <Card key={chapter.id || chapterIndex} className="overflow-hidden">
            {/* Chapter Header */}
            <Button
              type="button"
              variant="ghost"
              onClick={() =>
                onToggleChapter(chapter.id || `chapter-${chapterIndex}`)
              }
              className="h-auto w-full justify-between rounded-none p-4 hover:bg-muted/50"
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
            {expandedChapters.has(chapter.id || `chapter-${chapterIndex}`) && (
              <div className="border-t">
                {/* biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation> */}
                {chapter.lessons.map((lesson, lessonIndex) => {
                  const isSelected = selectedLesson?.id === lesson.id;
                  const uploadState = uploadManager.getUploadState(
                    lesson.id || ''
                  );

                  // Determine lesson status and get appropriate icon/color
                  let StatusIcon = Circle;
                  let iconClassName = 'text-muted-foreground';
                  let badgeVariant:
                    | 'default'
                    | 'secondary'
                    | 'destructive'
                    | 'outline' = 'outline';
                  let badgeText = 'Empty';

                  // Check upload state first - this takes priority
                  if (uploadState.status !== 'idle') {
                    switch (uploadState.status) {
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
                        badgeText = `${Math.round(uploadState.progress)}%`;
                        break;
                      }
                      case 'processing': {
                        StatusIcon = Loader2;
                        iconClassName = 'text-orange-600 animate-spin';
                        badgeVariant = 'secondary';
                        badgeText = 'Processing';
                        break;
                      }
                      case 'success': {
                        StatusIcon = CheckCircle;
                        iconClassName = 'text-green-600';
                        badgeVariant = 'default';
                        badgeText = 'Ready';
                        break;
                      }
                      case 'error': {
                        StatusIcon = AlertTriangle;
                        iconClassName = 'text-destructive';
                        badgeVariant = 'destructive';
                        badgeText = 'Failed';
                        break;
                      }
                      default: {
                        // No specific state handling
                        break;
                      }
                    }
                  } else if (lesson.content) {
                    // Check existing content if no active upload
                    if (lesson.contentType === 'VIDEO') {
                      if (
                        lesson.content.contentType === 'VIDEO' &&
                        lesson.content.mediaAssetId
                      ) {
                        switch (lesson.content.processingStatus) {
                          case 'READY': {
                            StatusIcon = CheckCircle;
                            iconClassName = 'text-green-600';
                            badgeVariant = 'default';
                            badgeText = 'Ready';
                            break;
                          }
                          case 'PROCESSING':
                          case 'PENDING': {
                            StatusIcon = Loader2;
                            iconClassName = 'text-orange-600 animate-spin';
                            badgeVariant = 'secondary';
                            badgeText = 'Processing';
                            break;
                          }
                          case 'FAILED': {
                            StatusIcon = AlertTriangle;
                            iconClassName = 'text-destructive';
                            badgeVariant = 'destructive';
                            badgeText = 'Failed';
                            break;
                          }
                          default: {
                            StatusIcon = Loader2;
                            iconClassName = 'text-orange-600 animate-spin';
                            badgeVariant = 'secondary';
                            badgeText = 'Processing';
                          }
                        }
                      }
                    } else if (
                      lesson.contentType === 'DOCUMENT' &&
                      lesson.content.contentType === 'DOCUMENT' &&
                      lesson.content.body?.trim()
                    ) {
                      StatusIcon = CheckCircle;
                      iconClassName = 'text-green-600';
                      badgeVariant = 'default';
                      badgeText = 'Ready';
                    }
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
                            <Play size={14} className="text-muted-foreground" />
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
                              <Badge variant="outline" className="h-5 text-xs">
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
        ))}
      </div>

      {/* Empty State */}
      {chapters.length === 0 && (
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
      )}
    </div>
  );
};
