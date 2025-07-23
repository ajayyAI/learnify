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
import { Separator } from '@/components/ui/separator';
import type { Chapter, Lesson } from '@/hooks/course-form/schema';
import { cn } from '@/lib/utils';
import { useCourseUploadContext } from '@/providers/course-upload-provider';

interface VideoContent {
  contentType: 'VIDEO';
  processingStatus?: 'READY' | 'PROCESSING' | 'FAILED' | 'PENDING';
  mediaAssetId?: string; // Only present when actual video file exists
  videoPlaybackData?: {
    playbackId: string;
  };
}
import {
  ChevronDown,
  ChevronRight,
  FileText,
  Play,
  RefreshCw,
} from 'lucide-react';
import type React from 'react';
import { useCallback } from 'react';
import { StatusBadge, type StatusType } from './status-badge';

interface LessonSelectorProps {
  chapters: Chapter[];
  expandedChapters: Set<string>;
  selectedLesson: Lesson | null;
  onToggleChapter: (chapterId: string) => void;
  onSelectLesson: (chapter: Chapter, lesson: Lesson) => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export const LessonSelector: React.FC<LessonSelectorProps> = ({
  chapters,
  expandedChapters,
  selectedLesson,
  onToggleChapter,
  onSelectLesson,
  onRefresh,
  isRefreshing = false,
}) => {
  const { getLessonUploads } = useCourseUploadContext();

  // Get lesson status from lesson content only (not resource uploads)
  const getLessonStatus = useCallback(
    (lesson: Lesson) => {
      // Priority 1: Check for active VIDEO uploads only
      const lessonUploads = getLessonUploads(lesson.id || '');
      const activeVideoUpload = lessonUploads.find(
        (upload) =>
          upload.type === 'video' &&
          !['completed', 'failed'].includes(upload.status)
      );

      if (activeVideoUpload) {
        return {
          status: activeVideoUpload.status,
          progress: activeVideoUpload.progress,
        };
      }

      // Priority 2: Check if lesson has content
      return getContentStatus(lesson);
    },
    [getLessonUploads]
  );

  // Check if lesson has active resource uploads (for indicator only)
  const hasActiveResourceUploads = useCallback(
    (lesson: Lesson) => {
      const lessonUploads = getLessonUploads(lesson.id || '');
      return lessonUploads.some(
        (upload) =>
          upload.type === 'resource' &&
          !['completed', 'failed'].includes(upload.status)
      );
    },
    [getLessonUploads]
  );

  // Helper function to determine content status
  const getContentStatus = useCallback((lesson: Lesson) => {
    if (
      lesson.contentType === 'VIDEO' &&
      lesson.content?.contentType === 'VIDEO'
    ) {
      return getVideoContentStatus(lesson.content);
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
  }, []);

  // Helper function to determine video content status
  const getVideoContentStatus = useCallback((content: VideoContent) => {
    // Priority 1: If we have video playback data, it's ready
    if (content.videoPlaybackData?.playbackId) {
      return { status: 'ready', progress: 100 };
    }

    // Priority 2: Check if we actually have a media asset ID
    // If no mediaAssetId, treat as empty even if status is PROCESSING
    // This handles the case where a lesson is created but no video is uploaded yet
    if (!content.mediaAssetId) {
      return { status: 'empty', progress: 0 };
    }

    // Priority 3: Check explicit processing status for actual media assets
    if (content.processingStatus === 'READY') {
      return { status: 'ready', progress: 100 };
    }
    if (content.processingStatus === 'PROCESSING') {
      return { status: 'processing', progress: 50 };
    }
    if (content.processingStatus === 'FAILED') {
      return { status: 'failed', progress: 0 };
    }
    if (content.processingStatus === 'PENDING') {
      return { status: 'processing', progress: 25 };
    }

    // Priority 4: If we have a mediaAssetId but no status, assume processing
    return { status: 'processing', progress: 25 };
  }, []);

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
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">Course Structure</CardTitle>
              <CardDescription>
                {isRefreshing
                  ? 'Refreshing...'
                  : `${readyLessons}/${totalLessons} lessons complete`}
              </CardDescription>
            </div>
            {onRefresh && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onRefresh}
                disabled={isRefreshing}
                className="h-8 w-8 p-0"
                title="Refresh content status"
              >
                <RefreshCw
                  size={14}
                  className={cn(isRefreshing && 'animate-spin')}
                />
              </Button>
            )}
          </div>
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
                <div className="flex items-center space-x-2">
                  <Badge variant="secondary" className="font-mono text-xs">
                    {chapterIndex + 1}
                  </Badge>
                </div>
              </Button>

              {/* Lessons List */}
              {isExpanded && (
                <div className="border-t bg-muted/20">
                  {chapter.lessons.map((lesson, lessonIndex) => {
                    const isSelected = selectedLesson?.id === lesson.id;
                    const statusInfo = getLessonStatus(lesson);
                    const hasResourceUploads = hasActiveResourceUploads(lesson);

                    return (
                      <div key={lesson.id || lessonIndex}>
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => onSelectLesson(chapter, lesson)}
                          className={cn(
                            'h-auto w-full justify-start rounded-none p-3 text-left',
                            isSelected
                              ? 'border-l-4 border-l-primary bg-primary/10 text-primary'
                              : 'hover:bg-background/50'
                          )}
                        >
                          <div className="flex w-full items-center space-x-3">
                            {/* Lesson Number */}
                            <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-muted font-medium text-xs">
                              {lessonIndex + 1}
                            </div>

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
                              <div className="flex items-center space-x-2">
                                <p
                                  className={cn(
                                    'truncate font-medium text-sm',
                                    isSelected
                                      ? 'text-primary'
                                      : 'text-foreground'
                                  )}
                                >
                                  {lesson.title}
                                </p>
                                {/* Resource Upload Indicator */}
                                {hasResourceUploads && (
                                  <div
                                    className="h-2 w-2 animate-pulse rounded-full bg-blue-500"
                                    title="Resources uploading"
                                  />
                                )}
                              </div>
                              <div className="mt-1 flex items-center space-x-2">
                                <StatusBadge
                                  status={statusInfo.status as StatusType}
                                  progress={statusInfo.progress}
                                  className="h-5 text-xs"
                                />
                                {lesson.isFreePreview && (
                                  <Badge
                                    variant="outline"
                                    className="h-5 text-xs"
                                  >
                                    Preview
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        </Button>
                        {lessonIndex < chapter.lessons.length - 1 && (
                          <Separator className="ml-12" />
                        )}
                      </div>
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
