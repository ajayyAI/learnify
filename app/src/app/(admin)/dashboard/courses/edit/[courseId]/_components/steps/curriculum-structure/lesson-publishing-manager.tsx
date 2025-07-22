'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import type { Lesson } from '@/hooks/course-form/schema';
import { publishLesson, unpublishLesson } from '@/services';
import { AssetStatus, ContentType, PublishStatus } from '@/types';
import { canPublishLesson, canUnpublishLesson } from '@/utils/lesson-utils';
import {
  AlertCircle,
  CheckCircle,
  Clock,
  Eye,
  FileText,
  Video,
} from 'lucide-react';
import React, { useState } from 'react';
import FormSection from '../../shared/form-section';

interface LessonPublishingManagerProps {
  courseId: string;
  courseStatus: PublishStatus;
  lessons: Lesson[];
}

export function LessonPublishingManager({
  courseId,
  courseStatus,
  lessons,
}: LessonPublishingManagerProps) {
  // Per-lesson processing and error state
  const [processing, setProcessing] = useState<{ [lessonId: string]: boolean }>(
    {}
  );
  const [errors, setErrors] = useState<{ [lessonId: string]: string | null }>(
    {}
  );
  const [localLessons, setLocalLessons] = useState(lessons);

  // Update localLessons if lessons prop changes (e.g., on parent rerender)
  React.useEffect(() => {
    setLocalLessons(lessons);
  }, [lessons]);

  // Only show for published courses
  if (courseStatus !== PublishStatus.PUBLISHED) {
    return null;
  }

  if (localLessons.length === 0) {
    return (
      <FormSection
        title="Lesson Publishing Status"
        icon={<Clock className="h-5 w-5" />}
        className="rounded-xl border-2 bg-card/50 backdrop-blur-sm"
      >
        <div className="text-muted-foreground text-sm">
          No lessons found in this course.
        </div>
      </FormSection>
    );
  }

  const draftLessons = localLessons.filter(
    (lesson) => lesson.status === PublishStatus.DRAFT
  );
  const publishedLessons = localLessons.filter(
    (lesson) => lesson.status === PublishStatus.PUBLISHED
  );

  // Optimistic publish
  const handlePublish = async (lessonId: string) => {
    setProcessing((prev) => ({ ...prev, [lessonId]: true }));
    setErrors((prev) => ({ ...prev, [lessonId]: null }));
    // Optimistically update UI
    setLocalLessons((prev) =>
      prev.map((l) =>
        l.id === lessonId ? { ...l, status: PublishStatus.PUBLISHED } : l
      )
    );
    try {
      const resp = await publishLesson(courseId, lessonId);
      if (!resp.success) throw new Error(resp.error || 'Failed to publish');
      // Optionally update with returned lesson data if available
    } catch (err: unknown) {
      // Revert optimistic update
      setLocalLessons((prev) =>
        prev.map((l) =>
          l.id === lessonId ? { ...l, status: PublishStatus.DRAFT } : l
        )
      );
      const message =
        err instanceof Error
          ? err.message
          : typeof err === 'string'
            ? err
            : 'Error';
      setErrors((prev) => ({ ...prev, [lessonId]: message }));
    } finally {
      setProcessing((prev) => ({ ...prev, [lessonId]: false }));
    }
  };

  // Optimistic unpublish
  const handleUnpublish = async (lessonId: string) => {
    setProcessing((prev) => ({ ...prev, [lessonId]: true }));
    setErrors((prev) => ({ ...prev, [lessonId]: null }));
    setLocalLessons((prev) =>
      prev.map((l) =>
        l.id === lessonId ? { ...l, status: PublishStatus.DRAFT } : l
      )
    );
    try {
      const resp = await unpublishLesson(courseId, lessonId);
      if (!resp.success) throw new Error(resp.error || 'Failed to unpublish');
    } catch (err: unknown) {
      // Revert optimistic update
      setLocalLessons((prev) =>
        prev.map((l) =>
          l.id === lessonId ? { ...l, status: PublishStatus.PUBLISHED } : l
        )
      );
      const message =
        err instanceof Error
          ? err.message
          : typeof err === 'string'
            ? err
            : 'Error';
      setErrors((prev) => ({ ...prev, [lessonId]: message }));
    } finally {
      setProcessing((prev) => ({ ...prev, [lessonId]: false }));
    }
  };

  return (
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
                return (
                  <LessonPublishingItem
                    key={lessonKey}
                    lesson={lesson}
                    onPublish={handlePublish}
                    onUnpublish={handleUnpublish}
                    isProcessing={!!processing[lessonKey]}
                    error={errors[lessonKey]}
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
                return (
                  <LessonPublishingItem
                    key={lessonKey}
                    lesson={lesson}
                    onPublish={handlePublish}
                    onUnpublish={handleUnpublish}
                    isProcessing={!!processing[lessonKey]}
                    error={errors[lessonKey]}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>
    </FormSection>
  );
}

interface LessonPublishingItemProps {
  lesson: Lesson;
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

  const handlePublish = () => {
    if (lesson.id) {
      onPublish(lesson.id);
    }
  };

  const handleUnpublish = () => {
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
            {lesson.contentType === ContentType.VIDEO &&
            // biome-ignore lint/suspicious/noExplicitAny: <explanation>
            !(lesson.content as any)?.mediaAssetId
              ? 'No media content'
              : lesson.contentType === ContentType.VIDEO &&
                  // biome-ignore lint/suspicious/noExplicitAny: <explanation>
                  (lesson.content as any)?.status !== AssetStatus.READY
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
