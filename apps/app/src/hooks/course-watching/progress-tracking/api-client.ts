'use client';

import type { ContentType } from '@learnify/types';
import { API_CONFIG, STORAGE_KEYS } from './constants';
import type {
  ApiClientConfig,
  ProgressUpdateQueueItem,
  ProgressUpdateRequest,
} from './types';

/**
 * API client for progress tracking with offline support and retry logic
 */
export class ProgressApiClient {
  private static instance: ProgressApiClient;
  private updateQueue: ProgressUpdateQueueItem[] = [];
  private processingQueue = false;
  private config: ApiClientConfig;
  private offlineUpdates: ProgressUpdateQueueItem[] = [];
  private networkStatus: 'online' | 'offline' = 'online';

  /**
   * Creates a new ProgressApiClient instance
   */
  private constructor(config: Partial<ApiClientConfig> = {}) {
    this.config = {
      maxRetries: config.maxRetries ?? API_CONFIG.MAX_RETRIES,
      retryDelay: config.retryDelay ?? API_CONFIG.RETRY_DELAY_MS,
      batchSize: config.batchSize ?? API_CONFIG.BATCH_SIZE,
      offlineSupport: config.offlineSupport ?? API_CONFIG.OFFLINE_SUPPORT,
    };

    // Setup network status monitoring
    if (typeof window !== 'undefined') {
      this.networkStatus = navigator.onLine ? 'online' : 'offline';
      window.addEventListener('online', this.handleOnline);
      window.addEventListener('offline', this.handleOffline);
      this.loadOfflineUpdates();
    }
  }

  /**
   * Gets the singleton instance
   */
  static getInstance(config?: Partial<ApiClientConfig>): ProgressApiClient {
    if (!ProgressApiClient.instance) {
      ProgressApiClient.instance = new ProgressApiClient(config);
    }
    return ProgressApiClient.instance;
  }

  /**
   * Handles online event
   */
  private handleOnline = (): void => {
    this.networkStatus = 'online';
    if (this.offlineUpdates.length > 0) {
      this.processOfflineUpdates();
    }
  };

  /**
   * Handles offline event
   */
  private handleOffline = (): void => {
    this.networkStatus = 'offline';
  };

  /**
   * Loads offline updates from localStorage
   */
  private loadOfflineUpdates(): void {
    if (typeof window === 'undefined' || !this.config.offlineSupport) return;

    try {
      const savedUpdates = localStorage.getItem(STORAGE_KEYS.OFFLINE_UPDATES);
      if (savedUpdates) {
        this.offlineUpdates = JSON.parse(savedUpdates);
      }
    } catch (_error) {
      this.offlineUpdates = [];
    }
  }

  /**
   * Saves offline updates to localStorage
   */
  private saveOfflineUpdates(): void {
    if (typeof window === 'undefined' || !this.config.offlineSupport) return;

    try {
      localStorage.setItem(
        STORAGE_KEYS.OFFLINE_UPDATES,
        JSON.stringify(this.offlineUpdates)
      );
    } catch (_error) {
      // Non-critical error, continue
    }
  }

  /**
   * Processes offline updates
   */
  private async processOfflineUpdates(): Promise<void> {
    if (this.networkStatus === 'offline' || this.offlineUpdates.length === 0)
      return;

    // Add offline updates to the main queue
    this.updateQueue.push(...this.offlineUpdates);
    this.offlineUpdates = [];
    this.saveOfflineUpdates();

    // Process the queue
    if (!this.processingQueue) {
      await this.processQueue();
    }
  }

  /**
   * Queues a progress update
   */
  queueProgressUpdate(
    courseId: string,
    lessonId: string,
    data: ProgressUpdateRequest
  ): void {
    // Create queue item
    const queueItem: ProgressUpdateQueueItem = {
      courseId,
      lessonId,
      data,
      timestamp: Date.now(),
      retryCount: 0,
    };

    // If offline, store in offline queue
    if (this.networkStatus === 'offline' && this.config.offlineSupport) {
      this.offlineUpdates.push(queueItem);
      this.saveOfflineUpdates();
      return;
    }

    // Add to main queue
    this.updateQueue.push(queueItem);

    // Process queue if not already processing
    if (!this.processingQueue) {
      this.processQueue();
    }
  }

  /**
   * Processes the queue synchronously
   * Used for cleanup before unmounting components
   */
  processQueueSync(): void {
    if (this.updateQueue.length === 0 || this.processingQueue) return;

    this.processQueue().catch(() => {
      // Silently handle errors during sync processing
    });
  }

  /**
   * Processes the update queue
   */
  private async processQueue(): Promise<void> {
    if (this.processingQueue || this.updateQueue.length === 0) return;

    this.processingQueue = true;

    try {
      // Process updates in batches
      while (this.updateQueue.length > 0) {
        // Get batch of updates
        const batch = this.updateQueue.splice(0, this.config.batchSize);

        // Process batch in parallel
        await Promise.all(
          batch.map(async (item) => {
            try {
              await this.updateLessonProgress(
                item.courseId,
                item.lessonId,
                item.data
              );
            } catch (_error) {
              // Handle failed update
              if (item.retryCount < this.config.maxRetries) {
                // Increment retry count and add back to queue
                item.retryCount++;
                this.updateQueue.push(item);
              } else if (this.config.offlineSupport) {
                // Max retries reached, store for offline processing
                this.offlineUpdates.push(item);
                this.saveOfflineUpdates();
              }
            }
          })
        );
      }
    } finally {
      this.processingQueue = false;
    }
  }

  /**
   * Updates lesson progress
   */
  private async updateLessonProgress(
    _courseId: string,
    lessonId: string,
    data: ProgressUpdateRequest
  ): Promise<{ success: boolean }> {
    // Build the API URL
    const apiUrl = `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/v1/courses/lesson/${lessonId}/progress`;

    const response = await fetch(apiUrl, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error(`Failed to update progress: ${response.statusText}`);
    }

    return { success: true };
  }

  /**
   * Marks a lesson as complete
   */
  markLessonComplete(
    courseId: string,
    lessonId: string,
    _contentType: ContentType
  ): void {
    const data: ProgressUpdateRequest = {
      lessonId,
      isCompleted: true,
      progressPercentage: 100,
    };

    this.queueProgressUpdate(courseId, lessonId, data);
  }

  /**
   * Cleans up event listeners
   */
  cleanup(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', this.handleOnline);
      window.removeEventListener('offline', this.handleOffline);
    }
  }
}
