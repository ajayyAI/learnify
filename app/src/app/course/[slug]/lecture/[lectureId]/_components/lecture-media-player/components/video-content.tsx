'use client';

import { useLessonVideoData, useLessonVideoPreviewData } from '@/hooks/assets';
import type { VideoContentProps } from '@/hooks/course-watching';
import dynamic from 'next/dynamic';
import { memo } from 'react';
import { NavigationOverlay } from '../../navigation-overlay';
import { LoadingState } from './loading-state';

// Lazy load video player component
const BaseVideoPlayer = dynamic(
  () =>
    import('@/components/global/video-player').then((mod) => mod.VideoPlayer),
  {
    ssr: false,
    loading: () => <LoadingState />,
  }
);

/**
 * Video content component for the media player
 */
export const VideoContent = memo(function VideoContent({
  lesson,
  lectureId,
  isEnrolled,
  isFreePreview,
  progress,
  navigation,
  fullscreen,
}: VideoContentProps) {
  // Fetch video preview data
  const { data: previewData, isLoading: isPreviewLoading } =
    useLessonVideoPreviewData(lectureId, { enabled: isFreePreview });

  // Fetch full video data
  const { data: videoData, isLoading: isVideoDataLoading } = useLessonVideoData(
    lectureId,
    { enabled: !isFreePreview && isEnrolled }
  );

  // Determine loading state
  const isLoading = isFreePreview ? isPreviewLoading : isVideoDataLoading;

  // Show loading state if data is still loading
  if (isLoading) {
    return <LoadingState />;
  }

  // Get appropriate playback data based on preview status
  const playbackData = isFreePreview ? previewData : videoData;
  if (!playbackData) {
    return (
      <div className="flex aspect-video w-full items-center justify-center bg-black/80">
        <p className="text-white">Video unavailable</p>
      </div>
    );
  }

  const { playbackId, tokens, thumbnailUrl } = playbackData;
  const startTime = lesson.progress?.lastPosition || 0;
  // Extract props from the enhanced progress hook
  const { videoProps, resumeOptions } = progress;

  // Extract navigation and fullscreen props
  const { onPrevious, onNext, disablePrevious, disableNext } = navigation;
  const { isFullscreen, onFullscreenChange } = fullscreen;

  return (
    <div className="group relative aspect-video w-full overflow-hidden rounded-lg border border-white/20 transition-opacity duration-300">
      <BaseVideoPlayer
        ref={videoProps.ref}
        isFullscreen={isFullscreen}
        onFullscreenChange={onFullscreenChange}
        onTimeUpdate={videoProps.onTimeUpdate}
        onPlay={videoProps.onPlay}
        onPause={videoProps.onPause}
        playbackId={playbackId}
        playbackToken={tokens?.playback.token}
        poster={thumbnailUrl}
        // Use the lastPosition from enhanced progress hook
        startTime={
          resumeOptions.lastPosition > 0
            ? resumeOptions.lastPosition
            : startTime
        }
        title={lesson.title}
        autoPlay
        // Smart resume integration
        showSmartResume={resumeOptions.showResumePrompt}
        onSmartResume={resumeOptions.handleResumeFromPosition}
        onRestartVideo={resumeOptions.handleRestartVideo}
      />
      <NavigationOverlay
        disableNext={disableNext}
        disablePrevious={disablePrevious}
        onNext={onNext}
        onPrevious={onPrevious}
        alwaysVisible={true}
        isVideo={true}
      />
    </div>
  );
});
