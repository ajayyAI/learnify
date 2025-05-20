'use client';

import type { VideoPlayerHandle } from '@/components/global/video-player';
import { useLessonVideoData, useLessonVideoPreviewData } from '@/hooks/assets';
import { createMediaBridge } from '@/hooks/course-watching/player-types';
import dynamic from 'next/dynamic';
import { memo, useRef } from 'react';
import { NavigationOverlay } from '../../navigation-overlay';
import type { VideoContentProps } from '../types';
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
  isFullscreen,
  onFullscreenChange,
  onPrevious,
  onNext,
  disablePrevious,
  disableNext,
  progressTracking,
}: VideoContentProps) {
  // Initialize player ref
  const playerRef = useRef<VideoPlayerHandle>(null);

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
  const {
    updateVideoProgress,
    handleVideoEnded,
    showSmartResume,
    handleSmartResume,
    handleRestartVideo,
    setPlayerRef,
    lastPosition,
    handleVideoPlay,
    handleVideoPause,
  } = progressTracking;

  return (
    <div className="group relative aspect-video w-full transition-opacity duration-300">
      <BaseVideoPlayer
        isFullscreen={isFullscreen}
        onEnded={handleVideoEnded}
        onFullscreenChange={onFullscreenChange}
        onTimeUpdate={(currentTime, duration) =>
          updateVideoProgress(currentTime, duration)
        }
        onPlay={handleVideoPlay}
        onPause={handleVideoPause}
        playbackId={playbackId}
        playbackToken={tokens?.playback.token}
        poster={thumbnailUrl}
        ref={(player) => {
          // Set the local ref
          playerRef.current = player;
          // Use our type-safe bridge to convert VideoPlayerHandle to MediaPlayerBridge
          setPlayerRef(createMediaBridge(player));
        }}
        // Use the lastPosition from progress tracking if available
        startTime={lastPosition > 0 ? lastPosition : startTime}
        title={lesson.title}
        autoPlay
        // Smart resume integration
        showSmartResume={showSmartResume}
        onSmartResume={handleSmartResume}
        onRestartVideo={handleRestartVideo}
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
