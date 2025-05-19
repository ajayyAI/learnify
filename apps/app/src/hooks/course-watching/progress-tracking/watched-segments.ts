'use client';

/**
 * Watched segments tracker for video progress tracking
 *
 * This implements an industry-standard approach to tracking which parts of a video
 * have been watched, similar to platforms like Udemy, Coursera, and LinkedIn Learning.
 *
 * The video is divided into segments (default 5 seconds each), and we track which
 * segments have been watched. This prevents users from skipping to the end to mark
 * a video as complete without actually watching the content.
 */

// Default segment size in seconds
const DEFAULT_SEGMENT_SIZE = 5;

// Minimum watch time before tracking begins (in seconds)
const MIN_WATCH_TIME_BEFORE_TRACKING = 3;

export interface WatchedSegment {
  start: number;
  end: number;
  watched: boolean;
}

export interface WatchedSegmentsState {
  segments: WatchedSegment[];
  totalSegments: number;
  watchedSegments: number;
  watchedPercentage: number;
}

export class WatchedSegmentsTracker {
  private segments: WatchedSegment[] = [];
  private segmentSize: number;
  private duration = 0;
  private currentTime = 0;
  private lastUpdateTime = 0;
  private minWatchTimeReached = false;
  private isPlaying = false;

  constructor(segmentSize: number = DEFAULT_SEGMENT_SIZE) {
    this.segmentSize = segmentSize;
  }

  /**
   * Initialize the tracker with the video duration
   * @param duration Video duration in seconds
   */
  initialize(duration: number): void {
    if (duration <= 0 || !Number.isFinite(duration)) {
      return;
    }

    this.duration = duration;
    this.segments = [];

    // Create segments based on duration
    const totalSegments = Math.ceil(duration / this.segmentSize);

    for (let i = 0; i < totalSegments; i++) {
      const start = i * this.segmentSize;
      const end = Math.min((i + 1) * this.segmentSize, duration);

      this.segments.push({
        start,
        end,
        watched: false,
      });
    }
  }

  /**
   * Update the current playback state
   * @param currentTime Current video position in seconds
   * @param isPlaying Whether the video is currently playing
   */
  update(currentTime: number, isPlaying: boolean): void {
    const now = Date.now();

    // Store current state
    this.currentTime = currentTime;
    this.isPlaying = isPlaying;

    // Don't track until minimum watch time is reached
    if (
      !this.minWatchTimeReached &&
      currentTime >= MIN_WATCH_TIME_BEFORE_TRACKING
    ) {
      this.minWatchTimeReached = true;
    }

    // Only update segments if video is playing and minimum watch time has been reached
    if (isPlaying && this.minWatchTimeReached) {
      // Find current segment
      const currentSegmentIndex = this.findSegmentIndex(currentTime);

      if (currentSegmentIndex !== -1) {
        // Only mark as watched if we've spent enough time in this segment
        // This prevents marking segments as watched when skipping through the video
        const timeInSegment = (now - this.lastUpdateTime) / 1000;

        if (timeInSegment >= 1) {
          // Require at least 1 second in a segment to count it
          this.segments[currentSegmentIndex].watched = true;
        }
      }
    }

    this.lastUpdateTime = now;
  }

  /**
   * Find the index of the segment containing the given time
   * @param time Time in seconds
   * @returns Index of the segment, or -1 if not found
   */
  private findSegmentIndex(time: number): number {
    return this.segments.findIndex(
      (segment) => time >= segment.start && time < segment.end
    );
  }

  /**
   * Get the current state of watched segments
   * @returns Watched segments state
   */
  getState(): WatchedSegmentsState {
    const watchedSegments = this.segments.filter(
      (segment) => segment.watched
    ).length;
    const totalSegments = this.segments.length;
    const watchedPercentage =
      totalSegments > 0 ? (watchedSegments / totalSegments) * 100 : 0;

    return {
      segments: [...this.segments],
      totalSegments,
      watchedSegments,
      watchedPercentage,
    };
  }

  /**
   * Check if enough of the video has been watched to consider it complete
   * @param threshold Percentage threshold for completion (0-100)
   * @returns Whether the video should be considered complete
   */
  isCompleteByWatchedSegments(threshold: number): boolean {
    const { watchedPercentage } = this.getState();
    return watchedPercentage >= threshold;
  }

  /**
   * Import a previously saved state
   * @param state Saved state to import
   */
  importState(state: WatchedSegmentsState | null): void {
    if (!state || !state.segments || !Array.isArray(state.segments)) {
      return;
    }

    // Only import if the segment count matches (same duration)
    if (state.segments.length === this.segments.length) {
      this.segments = [...state.segments];
    }
  }

  /**
   * Reset the tracker
   */
  reset(): void {
    this.segments.forEach((segment) => {
      segment.watched = false;
    });
    this.currentTime = 0;
    this.minWatchTimeReached = false;
  }
}
