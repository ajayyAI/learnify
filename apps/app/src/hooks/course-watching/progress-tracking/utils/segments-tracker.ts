import type { WatchedSegmentsState } from '../types';

/**
 * Utility class for tracking watched segments of a video
 * Maintains an array of boolean values representing watched segments
 */
export class SegmentsTracker {
  private segments: boolean[] = [];
  private segmentSize: number;
  private lastPosition = 0;
  private duration = 0;
  private initialized = false;

  /**
   * Creates a new SegmentsTracker
   *
   * @param segmentSize Size of each segment in seconds
   */
  constructor(segmentSize: number) {
    this.segmentSize = segmentSize;
  }

  /**
   * Initializes the tracker with the video duration
   *
   * @param duration Video duration in seconds
   */
  initialize(duration: number): void {
    if (duration <= 0) {
      return;
    }

    this.duration = duration;
    const totalSegments = Math.ceil(duration / this.segmentSize);
    this.segments = new Array(totalSegments).fill(false);
    this.initialized = true;
  }

  /**
   * Updates the tracker with the current position
   *
   * @param currentPosition Current position in seconds
   * @param isPlaying Whether the video is currently playing
   */
  update(currentPosition: number, isPlaying: boolean): void {
    if (!this.initialized || currentPosition < 0) {
      return;
    }

    // Only mark segments as watched if the video is playing or if seeking
    if (
      isPlaying ||
      Math.abs(currentPosition - this.lastPosition) > this.segmentSize
    ) {
      const segmentIndex = Math.floor(currentPosition / this.segmentSize);

      // Mark the current segment as watched
      if (segmentIndex >= 0 && segmentIndex < this.segments.length) {
        this.segments[segmentIndex] = true;
      }
    }

    this.lastPosition = currentPosition;
  }

  /**
   * Gets the current state of watched segments
   *
   * @returns The watched segments state
   */
  getState(): WatchedSegmentsState {
    if (!this.initialized) {
      return {
        segments: [],
        segmentSize: this.segmentSize,
        watchedSegments: 0,
        totalSegments: 0,
        watchedPercentage: 0,
      };
    }

    const watchedSegments = this.segments.filter(Boolean).length;
    const totalSegments = this.segments.length;

    return {
      segments: [...this.segments],
      segmentSize: this.segmentSize,
      watchedSegments,
      totalSegments,
      watchedPercentage:
        totalSegments > 0 ? (watchedSegments / totalSegments) * 100 : 0,
    };
  }

  /**
   * Imports a previously saved state
   *
   * @param state The state to import
   */
  importState(state: WatchedSegmentsState | null): void {
    if (!state || !state.segments || !Array.isArray(state.segments)) {
      return;
    }

    // Initialize if needed
    if (!this.initialized && state.totalSegments > 0) {
      this.duration = state.totalSegments * state.segmentSize;
      this.initialize(this.duration);
    }

    // Import segments
    state.segments.forEach((watched, index) => {
      if (index < this.segments.length) {
        this.segments[index] = watched;
      }
    });
  }

  /**
   * Resets the tracker
   */
  reset(): void {
    if (this.initialized) {
      this.segments.fill(false);
    }
    this.lastPosition = 0;
  }
}
