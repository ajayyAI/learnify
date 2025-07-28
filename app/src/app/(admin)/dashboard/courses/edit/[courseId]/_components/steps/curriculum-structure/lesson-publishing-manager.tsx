'use client';

import { ConfirmationDialog } from '@/components/global/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  usePublishLesson,
  useUnpublishLesson,
} from '@/hooks/course-form/use-lesson-mutations';
import { AssetStatus, ContentType, PublishStatus } from '@/types';
import type { LessonResponse } from '@/types/course-form';
import { canPublishLesson, canUnpublishLesson } from '@/utils/lesson-utils';
import {
  AlertCircle,
  CheckCircle,
  Clock,
  Eye,
  FileText,
  Pause,
  Play,
  Video,
} from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import FormSection from '../../shared/form-section';

interface LessonPublishingManagerProps {
  courseId: string;
  courseStatus: PublishStatus;
  lessons: LessonResponse[];
}

export function LessonPublishingManager({
  courseId,
  courseStatus,
  lessons,
}: LessonPublishingManagerProps) {
  // Use React Query mutations for proper cache management
  const publishMutation = usePublishLesson(courseId);
  const unpublishMutation = useUnpublishLesson(courseId);

  // Confirmation dialog states
  const [showPublishDialog, setShowPublishDialog] = useState(false);
  const [showUnpublishDialog, setShowUnpublishDialog] = useState(false);
  const [pendingLessonId, setPendingLessonId] = useState<string | null>(null);

  // Only show for published courses
  if (courseStatus !== PublishStatus.PUBLISHED) {
    return null;
  }

  if (lessons.length === 0) {
    return null;
  }

  const draftLessons = lessons.filter(
    (lesson) => lesson.status === PublishStatus.DRAFT
  );
  const publishedLessons = lessons.filter(
    (lesson) => lesson.status === PublishStatus.PUBLISHED
  );

  // Handle publish using React Query mutation
  const handlePublish = async (lessonId: string) => {
    try {
      await publishMutation.mutateAsync(lessonId);
    } catch (_error) {
      // Error handling is done in the mutation hook
    } finally {
      setPendingLessonId(null); // Clear pending state regardless of success/failure
    }
  };

  // Handle unpublish using React Query mutation
  const handleUnpublish = async (lessonId: string) => {
    try {
      await unpublishMutation.mutateAsync(lessonId);
    } catch (_error) {
      // Error handling is done in the mutation hook
    } finally {
      setPendingLessonId(null); // Clear pending state regardless of success/failure
    }
  };

  // Confirmation dialog handlers
  const handlePublishConfirm = () => {
    if (pendingLessonId) {
      handlePublish(pendingLessonId);
      setShowPublishDialog(false);
    }
  };

  const handleUnpublishConfirm = () => {
    if (pendingLessonId) {
      handleUnpublish(pendingLessonId);
      setShowUnpublishDialog(false);
    }
  };

  // Trigger confirmation dialogs
  const triggerPublishDialog = (lessonId: string) => {
    setPendingLessonId(lessonId);
    setShowPublishDialog(true);
  };

  const triggerUnpublishDialog = (lessonId: string) => {
    setPendingLessonId(lessonId);
    setShowUnpublishDialog(true);
  };

  return (
    <section
      aria-label="Lesson publishing controls"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <FormSection
        title="Lesson Publishing Status"
        description="Manage which lessons are published and visible to students. New lessons in published courses start as drafts."
        icon={<Clock className="h-5 w-5" />}
        className="rounded-xl border-2 bg-card/50 backdrop-blur-sm"
      >
        <div className="space-y-6">
          {/* Summary */}
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <span>{publishedLessons.length} Published</span>
            </div>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-yellow-600" />
              <span>{draftLessons.length} Draft</span>
            </div>
          </div>

          {/* Draft lessons that need attention */}
          {draftLessons.length > 0 && (
            <div>
              <h4 className="mb-3 font-medium text-sm text-yellow-700">
                Draft Lessons - Need Publishing
              </h4>
              <div className="space-y-3">
                {draftLessons.map((lesson) => {
                  const lessonKey = lesson.id ?? '';
                  const isCurrentlyProcessing =
                    publishMutation.isPending && pendingLessonId === lessonKey;
                  const hasError =
                    publishMutation.isError && pendingLessonId === lessonKey;
                  return (
                    <LessonPublishingItem
                      key={lessonKey}
                      lesson={lesson}
                      onPublish={triggerPublishDialog}
                      onUnpublish={triggerUnpublishDialog}
                      isProcessing={isCurrentlyProcessing}
                      error={
                        hasError
                          ? publishMutation.error?.message ||
                            'Failed to publish'
                          : null
                      }
                    />
                  );
                })}
              </div>
            </div>
          )}

          {draftLessons.length > 0 && publishedLessons.length > 0 && (
            <Separator />
          )}

          {/* Published lessons */}
          {publishedLessons.length > 0 && (
            <div>
              <h4 className="mb-3 font-medium text-green-700 text-sm">
                Published Lessons
              </h4>
              <div className="space-y-3">
                {publishedLessons.map((lesson) => {
                  const lessonKey = lesson.id ?? '';
                  const isCurrentlyProcessing =
                    unpublishMutation.isPending &&
                    pendingLessonId === lessonKey;
                  const hasError =
                    unpublishMutation.isError && pendingLessonId === lessonKey;
                  return (
                    <LessonPublishingItem
                      key={lessonKey}
                      lesson={lesson}
                      onPublish={triggerPublishDialog}
                      onUnpublish={triggerUnpublishDialog}
                      isProcessing={isCurrentlyProcessing}
                      error={
                        hasError
                          ? unpublishMutation.error?.message ||
                            'Failed to unpublish'
                          : null
                      }
                    />
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </FormSection>

      {/* Publish Confirmation Dialog */}
      <ConfirmationDialog
        open={showPublishDialog}
        onOpenChange={(open) => {
          setShowPublishDialog(open);
          if (!open) {
            setPendingLessonId(null);
          }
        }}
        title="Publish Lesson"
        description="Are you sure you want to publish this lesson? It will be visible to students and they can start watching it."
        icon={<Play size={20} />}
        confirmLabel="Publish Lesson"
        cancelLabel="Cancel"
        confirmVariant="default"
        onConfirm={handlePublishConfirm}
        loading={publishMutation.isPending}
      />

      {/* Unpublish Confirmation Dialog */}
      <ConfirmationDialog
        open={showUnpublishDialog}
        onOpenChange={(open) => {
          setShowUnpublishDialog(open);
          if (!open) {
            setPendingLessonId(null);
          }
        }}
        title="Unpublish Lesson"
        description="Are you sure you want to unpublish this lesson? It will no longer be visible to students and will be set back to draft status."
        icon={<Pause size={20} />}
        confirmLabel="Unpublish Lesson"
        cancelLabel="Keep Published"
        confirmVariant="destructive"
        onConfirm={handleUnpublishConfirm}
        loading={unpublishMutation.isPending}
      />
    </section>
  );
}

interface LessonPublishingItemProps {
  lesson: LessonResponse;
  onPublish: (lessonId: string) => void;
  onUnpublish: (lessonId: string) => void;
  isProcessing: boolean;
  error?: string | null;
}

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
function LessonPublishingItem({
  lesson,
  onPublish,
  onUnpublish,
  isProcessing,
  error,
}: LessonPublishingItemProps) {
  const isPublished = lesson.status === PublishStatus.PUBLISHED;
  const hasCompletions = (lesson._count?.progress ?? 0) > 0;

  const handlePublish = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (lesson.id) {
      onPublish(lesson.id);
    }
  };

  const handleUnpublish = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (lesson.id) {
      onUnpublish(lesson.id);
    }
  };

  return (
    <div className="flex items-center justify-between rounded-xl border-2 bg-background/50 p-3 backdrop-blur-sm">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-3">
          {/* Content type icon */}
          {lesson.contentType === ContentType.VIDEO ? (
            <Video className="h-4 w-4 text-blue-600" />
          ) : (
            <FileText className="h-4 w-4 text-green-600" />
          )}

          {/* Lesson info */}
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center gap-2">
              <p className="truncate font-medium text-sm">{lesson.title}</p>
              <Badge
                variant={isPublished ? 'default' : 'secondary'}
                className={
                  isPublished
                    ? 'bg-green-100 text-green-800'
                    : 'bg-yellow-100 text-yellow-800'
                }
              >
                {lesson.status}
              </Badge>
            </div>
            {/* Additional info */}
            <div className="mt-1 flex items-center gap-4">
              {hasCompletions && (
                <div className="flex items-center gap-1 text-muted-foreground text-xs">
                  <Eye className="h-3 w-3" />
                  <span>Has completions</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="ml-4 flex items-center gap-2">
        {isPublished
          ? canUnpublishLesson(lesson) && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleUnpublish}
                disabled={isProcessing}
                className="rounded-xl"
              >
                {isProcessing ? 'Unpublishing...' : 'Unpublish'}
              </Button>
            )
          : canPublishLesson(lesson) && (
              <Button
                type="button"
                size="sm"
                onClick={handlePublish}
                disabled={isProcessing}
                className="rounded-xl"
              >
                {isProcessing ? 'Publishing...' : 'Publish'}
              </Button>
            )}

        {/* Show reason if cannot publish/unpublish */}
        {!canPublishLesson(lesson) && !isPublished && (
          <div className="text-muted-foreground text-xs">
            {lesson.contentType === ContentType.VIDEO && !lesson.mediaAsset?.id
              ? 'No media content'
              : lesson.contentType === ContentType.VIDEO &&
                  lesson.mediaAsset?.status !== AssetStatus.READY
                ? 'Media processing'
                : 'Content not ready'}
          </div>
        )}

        {!canUnpublishLesson(lesson) && isPublished && hasCompletions && (
          <div className="text-muted-foreground text-xs">
            Cannot unpublish - has completions
          </div>
        )}
        {/* Error icon with tooltip */}
        {error && (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="ml-2 cursor-pointer">
                <AlertCircle className="h-4 w-4 text-destructive" />
              </span>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-xs break-words">
              {error}
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    </div>
  );
}
