'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import type { Lesson } from '@/hooks/course-form/schema';
import {
  usePublishLesson,
  useUnpublishLesson,
} from '@/hooks/course-form/use-lesson-mutations';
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
  const { mutate: publish, isPending: isPublishing } =
    usePublishLesson(courseId);
  const { mutate: unpublish, isPending: isUnpublishing } =
    useUnpublishLesson(courseId);

  // Only show for published courses
  if (courseStatus !== PublishStatus.PUBLISHED) {
    return null;
  }

  if (lessons.length === 0) {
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

  const draftLessons = lessons.filter(
    (lesson) => lesson.status === PublishStatus.DRAFT
  );
  const publishedLessons = lessons.filter(
    (lesson) => lesson.status === PublishStatus.PUBLISHED
  );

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
              {draftLessons.map((lesson) => (
                <LessonPublishingItem
                  key={lesson.id}
                  lesson={lesson}
                  onPublish={publish}
                  onUnpublish={unpublish}
                  isProcessing={isPublishing || isUnpublishing}
                />
              ))}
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
              {publishedLessons.map((lesson) => (
                <LessonPublishingItem
                  key={lesson.id}
                  lesson={lesson}
                  onPublish={publish}
                  onUnpublish={unpublish}
                  isProcessing={isPublishing || isUnpublishing}
                />
              ))}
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
}

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
function LessonPublishingItem({
  lesson,
  onPublish,
  onUnpublish,
  isProcessing,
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
      </div>
    </div>
  );
}
