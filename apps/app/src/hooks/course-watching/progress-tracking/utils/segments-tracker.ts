import type { WatchedSegmentsState } from '../types';

/**
 * Type for segment ranges used in memory optimization
 * Each range represents a continuous block of watched segments [startIndex, endIndex]
 */
type SegmentRange = [number, number];

/**
 * Utility class for tracking watched segments of a video
 * Maintains an array of boolean values representing watched segments
 * For long videos, uses an optimized range-based representation to reduce memory usage
 */
export class SegmentsTracker {
  private segments: boolean[] = [];
  private segmentSize: number;
  private lastPosition = 0;
  private duration = 0;
  private initialized = false;
  private optimized = false;
  private ranges: SegmentRange[] = [];
  private watchedSegmentsCount = 0;

  // Threshold for switching to optimized storage (500 segments = ~42 min video at 5s segments)
  private static OPTIMIZATION_THRESHOLD = 500;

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
    this.watchedSegmentsCount = 0;
    this.optimized = false;
    this.ranges = [];
    this.initialized = true;

    // Check if we should start with optimized storage for very long videos
    if (totalSegments > SegmentsTracker.OPTIMIZATION_THRESHOLD) {
      this.optimized = true;
    }
  }

  /**
   * Marks a segment as watched and handles optimization if needed
   * @param segmentIndex The index of the segment to mark as watched
   */
  private markSegmentAsWatched(segmentIndex: number): void {
    if (segmentIndex < 0 || segmentIndex >= this.segments.length) {
      return;
    }

    const wasWatched = this.segments[segmentIndex];
    if (wasWatched) {
      return;
    }

    this.segments[segmentIndex] = true;
    this.watchedSegmentsCount++;

    if (this.optimized) {
      this.updateRanges(segmentIndex);
    }

    this.checkForOptimization();
  }

  /**
   * Checks if we should switch to optimized storage
   */
  private checkForOptimization(): void {
    if (
      !this.optimized &&
      this.segments.length > SegmentsTracker.OPTIMIZATION_THRESHOLD
    ) {
      this.convertToOptimizedStorage();
    }
  }

  /**
   * Determines if we should update the segment based on playback state
   */
  private shouldUpdateSegment(
    currentPosition: number,
    isPlaying: boolean
  ): boolean {
    return (
      isPlaying ||
      Math.abs(currentPosition - this.lastPosition) > this.segmentSize
    );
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

    if (this.shouldUpdateSegment(currentPosition, isPlaying)) {
      const segmentIndex = Math.floor(currentPosition / this.segmentSize);
      this.markSegmentAsWatched(segmentIndex);
    }

    this.lastPosition = currentPosition;
  }

  /**
   * Updates segment ranges when a new segment is watched
   * This is used for memory optimization with long videos
   *
   * @param segmentIndex The index of the newly watched segment
   */
  private updateRanges(segmentIndex: number): void {
    // Find if this segment extends or is adjacent to an existing range
    let merged = false;

    for (let i = 0; i < this.ranges.length; i++) {
      const [start, end] = this.ranges[i];

      // Check if segment is adjacent to or within this range
      if (segmentIndex === start - 1) {
        // Extend range start
        this.ranges[i] = [segmentIndex, end];
        merged = true;
        break;
      }
      if (segmentIndex === end + 1) {
        // Extend range end
        this.ranges[i] = [start, segmentIndex];
        merged = true;
        break;
      }
      if (segmentIndex >= start && segmentIndex <= end) {
        // Already in range
        merged = true;
        break;
      }
    }

    // If not merged with existing range, create a new one
    if (!merged) {
      this.ranges.push([segmentIndex, segmentIndex]);

      // Sort ranges by start index for better performance in future operations
      this.ranges.sort((a, b) => a[0] - b[0]);

      // Merge any overlapping ranges after adding new one
      this.mergeOverlappingRanges();
    }
  }

  /**
   * Merges any overlapping ranges to maintain optimal storage
   */
  private mergeOverlappingRanges(): void {
    if (this.ranges.length <= 1) return;

    const mergedRanges: SegmentRange[] = [];
    let currentRange = this.ranges[0];

    for (let i = 1; i < this.ranges.length; i++) {
      const [currentStart, currentEnd] = currentRange;
      const [nextStart, nextEnd] = this.ranges[i];

      // Check if ranges overlap or are adjacent
      if (nextStart <= currentEnd + 1) {
        // Merge ranges
        currentRange = [currentStart, Math.max(currentEnd, nextEnd)];
      } else {
        // No overlap, add current range and move to next
        mergedRanges.push(currentRange);
        currentRange = this.ranges[i];
      }
    }

    // Add the last range
    mergedRanges.push(currentRange);
    this.ranges = mergedRanges;
  }

  /**
   * Converts the boolean array representation to a more memory-efficient
   * range-based representation for long videos
   */
  private convertToOptimizedStorage(): void {
    if (this.optimized) return;

    this.ranges = [];
    let rangeStart = -1;

    // Convert boolean array to ranges
    for (let i = 0; i < this.segments.length; i++) {
      if (this.segments[i] && rangeStart === -1) {
        rangeStart = i;
      } else if (!this.segments[i] && rangeStart !== -1) {
        this.ranges.push([rangeStart, i - 1]);
        rangeStart = -1;
      }
    }

    // Handle case where the last segment is watched
    if (rangeStart !== -1) {
      this.ranges.push([rangeStart, this.segments.length - 1]);
    }

    this.optimized = true;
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

    const totalSegments = this.segments.length;
    let watchedSegments: number;
    let segmentsArray: boolean[];

    if (this.optimized) {
      // For optimized storage, reconstruct segments array from ranges
      watchedSegments = this.watchedSegmentsCount;

      // Only reconstruct the full segments array when needed for export
      segmentsArray = new Array(totalSegments).fill(false);

      // Fill in watched segments from ranges
      for (const [start, end] of this.ranges) {
        for (let i = start; i <= end; i++) {
          if (i < segmentsArray.length) {
            segmentsArray[i] = true;
          }
        }
      }
    } else {
      // For standard storage, use the segments array directly
      watchedSegments = this.watchedSegmentsCount;
      segmentsArray = [...this.segments];
    }

    return {
      segments: segmentsArray,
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

    // Import segments and count watched segments
    this.watchedSegmentsCount = 0;

    state.segments.forEach((watched, index) => {
      if (index < this.segments.length) {
        if (watched) {
          this.watchedSegmentsCount++;
        }
        this.segments[index] = watched;
      }
    });

    // If this is a long video, convert to optimized storage
    if (this.segments.length > SegmentsTracker.OPTIMIZATION_THRESHOLD) {
      this.convertToOptimizedStorage();
    }
  }

  /**
   * Resets the tracker
   */
  reset(): void {
    if (this.initialized) {
      this.segments.fill(false);
      this.watchedSegmentsCount = 0;
      this.ranges = [];
    }
    this.lastPosition = 0;
  }
}
