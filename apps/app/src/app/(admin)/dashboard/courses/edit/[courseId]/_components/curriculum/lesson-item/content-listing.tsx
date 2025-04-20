'use client';

import { ConfirmationDialog } from '@/components/global/dialog';
import { VideoPlayer } from '@/components/global/video-player';
import { useLessonVideoData } from '@/hooks/assets';
import { ContentType, type DocumentContent, type VideoContent } from '@/types';
import { Badge } from '@learnify/design-system/components/ui/badge';
import { Button } from '@learnify/design-system/components/ui/button';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { formatDistanceToNow } from 'date-fns';
import {
  AlertTriangle,
  Calendar,
  Clock,
  Edit,
  FileText,
  Play,
  RefreshCw,
  Video,
} from 'lucide-react';
import { memo, useState } from 'react';

export interface ContentListingProps {
  /**
   * Type of content
   */
  contentType: ContentType;
  /**
   * Content data
   */
  content?: DocumentContent | null;
  /**
   * Video data if content type is video
   */
  videoData?: VideoContent | null;
  /**
   * Loading state to display skeletons
   */
  isLoading?: boolean;
  /**
   * Called when edit button is clicked
   */
  onEdit?: () => void;
  /**
   * Called when replace button is clicked
   */
  onReplace?: () => void;
  /**
   * Whether to show the edit button
   */
  showEditButton?: boolean;
  /**
   * Whether to show the replace button
   */
  showReplaceButton?: boolean;
}

/**
 * Component to display existing content details with options to edit or replace
 */
export const ContentListing = memo(function ContentListing({
  contentType,
  content,
  videoData,
  onEdit,
  onReplace,
  showEditButton = true,
  showReplaceButton = true,
  isLoading = false,
}: ContentListingProps) {
  const [showPreview, setShowPreview] = useState(false);
  const [videoLessonId, setVideoLessonId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<null | 'replace' | 'edit'>(null);

  // Fetch video data only when play button is clicked
  const { data: fullVideoData, isLoading: isVideoDataLoading } =
    useLessonVideoData(videoLessonId || '');

  // Handle play button click
  const handlePlayVideo = (lessonId: string) => {
    setVideoLessonId(lessonId);
    setShowPreview(true);
  };

  // Format duration for video content
  const formatDuration = (seconds?: number): string => {
    if (!seconds) return '0:00';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  // Handle replace button click
  const handleReplace = () => {
    onReplace?.();
  };

  // Render document content details
  const renderDocumentContent = () => {
    if (!content) return null;

    const readingTime = content.readingTimeMinutes || 0;
    const lastUpdated = content.lastUpdated
      ? formatDistanceToNow(new Date(content.lastUpdated), { addSuffix: true })
      : 'Unknown';

    return (
      <div className="rounded-md border p-4">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center">
            <div className="mr-2 flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <FileText className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h4 className="font-medium text-sm">Document Content</h4>
              <div className="flex items-center gap-2 text-muted-foreground text-xs">
                <Badge className="text-xs capitalize" variant="secondary">
                  {content.format || 'markdown'}
                </Badge>
                {readingTime > 0 && (
                  <div className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    <span>{readingTime} min read</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mb-4 rounded-md border bg-muted p-3">
          <p className="line-clamp-3 text-muted-foreground text-sm">
            {content.body?.substring(0, 200)}
            {(content.body?.length || 0) > 200 ? '...' : ''}
          </p>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-muted-foreground text-xs">
            <Calendar className="h-3 w-3" />
            <span>Updated {lastUpdated}</span>
          </div>
          <div className="flex gap-2">
            {showEditButton && (
              <Button
                className="gap-1"
                onClick={onEdit}
                size="sm"
                variant="outline"
              >
                <Edit className="h-3 w-3" />
                Edit
              </Button>
            )}
            {showReplaceButton && (
              <Button
                className="gap-1 border"
                onClick={() => setDialog('replace')}
                size="sm"
                variant="ghost"
              >
                <Video className="h-3 w-3" />
                Change to Video
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Render video content details
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: This function handles multiple states and conditions for video content
  const renderVideoContent = () => {
    if (!videoData) {
      return (
        <div className="flex aspect-video items-center justify-center rounded-md border bg-muted p-4">
          <p className="text-center text-muted-foreground text-sm">
            No video content available
          </p>
        </div>
      );
    }

    const duration = formatDuration(videoData.duration);
    const uploadDate = formatDistanceToNow(new Date(videoData.createdAt), {
      addSuffix: true,
    });
    const status = videoData.status || 'PROCESSING';
    const fileName = videoData.fileName || 'video.mp4';
    const isReady = status === 'READY';
    const isFailed = status === 'FAILED';

    return (
      <div className="rounded-md border p-4">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center">
            <div className="mr-2 flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <Video className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h4 className="font-medium text-sm">Video Content</h4>
              <div className="flex items-center gap-2 text-muted-foreground text-xs">
                <Badge
                  variant="outline"
                  className={`text-xs capitalize ${
                    isReady
                      ? 'bg-green-100 text-green-800'
                      : isFailed
                        ? 'bg-red-100 text-red-800'
                        : 'bg-yellow-100 text-yellow-800'
                  }`}
                >
                  {isReady ? 'Ready' : isFailed ? 'Failed' : 'Processing'}
                </Badge>
                <span>•</span>
                <span>{duration}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mb-4 flex flex-col gap-4 md:flex-row">
          {/* Video preview or player */}
          <div className="w-full max-w-[240px] rounded-lg border bg-muted/60 md:w-1/3">
            {showPreview && fullVideoData && fullVideoData.playbackId ? (
              // Video player when playing
              <div className="aspect-video w-full overflow-hidden rounded-md">
                <VideoPlayer
                  title={fileName}
                  autoPlay={false}
                  playbackId={fullVideoData.playbackId}
                  playbackToken={fullVideoData.tokens?.playback?.token}
                  poster={fullVideoData.thumbnailUrl}
                  thumbnailToken={fullVideoData.tokens?.thumbnail?.token}
                  style={{ width: '100%', height: '100%' }}
                />
              </div>
            ) : showPreview && isVideoDataLoading ? (
              // Loading state
              <div className="flex aspect-video w-full items-center justify-center rounded-md border bg-muted">
                <div className="text-center">
                  <div className="mx-auto mb-2 h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  <p className="text-sm">Loading video...</p>
                </div>
              </div>
            ) : showPreview &&
              !isVideoDataLoading &&
              !fullVideoData?.playbackId ? (
              // Error state
              <div className="flex aspect-video w-full items-center justify-center rounded-md border bg-muted p-4 text-center">
                <div>
                  <AlertTriangle
                    size={24}
                    className="mx-auto mb-2 text-destructive"
                  />
                  <p className="font-medium text-sm">Video not available</p>
                  <p className="mt-1 text-muted-foreground text-xs">
                    The video playback data is missing or invalid.
                  </p>
                </div>
              </div>
            ) : (
              // Play button template
              <button
                type="button"
                onClick={() => {
                  if (isReady && videoData?.lessonId) {
                    handlePlayVideo(videoData.lessonId);
                  }
                }}
                className={`flex aspect-video w-full items-center justify-center rounded-md ${
                  isReady ? 'cursor-pointer hover:bg-muted/80' : ''
                }`}
                disabled={!isReady}
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-white transition-transform hover:scale-105">
                  <Play size={32} />
                </div>
              </button>
            )}
          </div>

          {/* Video info */}
          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-medium text-sm">File name</span>
              <span className="text-muted-foreground text-xs">{fileName}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-medium text-sm">Duration</span>
              <span className="text-muted-foreground text-xs">{duration}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-medium text-sm">Uploaded</span>
              <span className="text-muted-foreground text-xs">
                {uploadDate}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-medium text-sm">Status</span>
              <Badge
                variant="outline"
                className={`text-xs ${
                  isReady
                    ? 'bg-green-100 text-green-800'
                    : isFailed
                      ? 'bg-red-100 text-red-800'
                      : 'bg-yellow-100 text-yellow-800'
                }`}
              >
                {isReady ? 'Ready' : isFailed ? 'Error' : 'Processing'}
              </Badge>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-muted-foreground text-xs">
            <Calendar className="h-3 w-3" />
            <span>Uploaded {uploadDate}</span>
          </div>
          <div className="flex gap-2">
            {isFailed && (
              <Button
                className="gap-1 border-red-200 text-red-500 hover:bg-red-50"
                onClick={onReplace}
                size="sm"
                variant="outline"
              >
                <RefreshCw className="h-3 w-3" />
                Retry Upload
              </Button>
            )}
            {showEditButton && (
              <Button
                className="gap-1"
                onClick={() => setDialog('edit')}
                size="sm"
                variant="outline"
              >
                <Edit className="h-3 w-3" />
                Edit
              </Button>
            )}
            {showReplaceButton && (
              <Button
                className="gap-1 border"
                onClick={() => setDialog('replace')}
                size="sm"
                variant="ghost"
              >
                <FileText className="h-3 w-3" />
                Change to Document
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  };

  // show loading skeletons to avoid flash
  if (isLoading) {
    if (contentType === ContentType.DOCUMENT) {
      return (
        <div className="animate-pulse rounded-md border p-4">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-16" />
              </div>
            </div>
          </div>
          <div className="mb-4 rounded-md border bg-muted p-3">
            <Skeleton className="h-16 w-full" />
          </div>
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-20" />
            <div className="flex gap-2">
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-8 w-16" />
            </div>
          </div>
        </div>
      );
    }
    return (
      <div className="animate-pulse rounded-md border p-4">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-16" />
            </div>
          </div>
        </div>
        <div className="mb-4 flex flex-col gap-4 md:flex-row">
          <Skeleton className="aspect-video w-full max-w-[240px] rounded-lg" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-24" />
          </div>
        </div>
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-20" />
          <div className="flex gap-2">
            <Skeleton className="h-8 w-16" />
            <Skeleton className="h-8 w-16" />
          </div>
        </div>
      </div>
    );
  }

  // Render based on content type
  return (
    <>
      {contentType === ContentType.DOCUMENT
        ? renderDocumentContent()
        : renderVideoContent()}

      {/* Reusable confirmation dialogs */}
      <ConfirmationDialog
        open={dialog === 'replace'}
        onOpenChange={(open) => setDialog(open ? 'replace' : null)}
        title="Confirm Content Type Change"
        description={
          contentType === ContentType.DOCUMENT
            ? "You're about to change from Document to Video content. This will remove your current document content."
            : "You're about to change from Video to Document content. This will remove your current video content."
        }
        icon={
          contentType === ContentType.DOCUMENT ? (
            <Video className="h-5 w-5 text-primary" />
          ) : (
            <FileText className="h-5 w-5 text-primary" />
          )
        }
        confirmLabel="Confirm"
        confirmVariant="destructive"
        onConfirm={handleReplace}
      />
      <ConfirmationDialog
        open={dialog === 'edit'}
        onOpenChange={(open) => setDialog(open ? 'edit' : null)}
        title="Confirm Edit"
        description="Editing this video lesson may overwrite existing video content. Continue?"
        icon={<AlertTriangle className="h-5 w-5 text-amber-500" />}
        confirmLabel="Edit"
        confirmVariant="default"
        // biome-ignore lint/suspicious/noEmptyBlockStatements: <explanation>
        onConfirm={onEdit ?? (() => {})}
      />
    </>
  );
});
