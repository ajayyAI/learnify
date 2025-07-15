'use client';

import type { Chapter, Lesson } from '@/hooks/course-form/schema';
import { createLessonVideoAsset } from '@/services/asset-service';
import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useCourseForm } from '../../shared/course-edit/form-context';
import { CourseStructureSidebar } from './course-structure-sidebar';
import { LessonContentUpload } from './lesson-content-upload';

interface LessonUploadState {
  status:
    | 'idle'
    | 'preparing'
    | 'uploading'
    | 'processing'
    | 'success'
    | 'error';
  progress: number;
  assetId?: string;
  error?: string;
  fileName?: string;
}

interface UploadManager {
  lessonUploads: Map<string, LessonUploadState>;
  startUpload: (lessonId: string, file: File) => Promise<void>;
  cancelUpload: (lessonId: string) => void;
  getUploadState: (lessonId: string) => LessonUploadState;
  updateUploadProgress: (lessonId: string, progress: number) => void;
  setUploadError: (lessonId: string, error: string) => void;
  setUploadSuccess: (lessonId: string, assetId: string) => void;
  clearUpload: (lessonId: string) => void;
}

// Simple rate limiting utility
class RateLimiter {
  private requests: number[] = [];
  private readonly maxRequests: number;
  private readonly timeWindow: number;

  constructor(maxRequests = 3, timeWindowMs = 10000) {
    this.maxRequests = maxRequests;
    this.timeWindow = timeWindowMs;
  }

  canMakeRequest(): boolean {
    const now = Date.now();
    // Remove old requests outside the time window
    this.requests = this.requests.filter(
      (time) => now - time < this.timeWindow
    );

    if (this.requests.length >= this.maxRequests) {
      return false;
    }

    this.requests.push(now);
    return true;
  }

  getTimeUntilNextRequest(): number {
    if (this.requests.length < this.maxRequests) {
      return 0;
    }

    const oldestRequest = Math.min(...this.requests);
    return Math.max(0, this.timeWindow - (Date.now() - oldestRequest));
  }
}

const ContentUploadStep: React.FC = () => {
  const { form } = useCourseForm();
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [selectedChapter, setSelectedChapter] = useState<Chapter | null>(null);
  const [expandedChapters, setExpandedChapters] = useState<Set<string>>(
    new Set()
  );

  // Centralized upload state management
  const [lessonUploads, setLessonUploads] = useState<
    Map<string, LessonUploadState>
  >(new Map());
  const activeUploadsRef = useRef<Map<string, AbortController>>(new Map());

  // Prevent duplicate API calls with request deduplication
  const pendingRequestsRef = useRef<Set<string>>(new Set());

  // Rate limiting - max 3 requests per 10 seconds
  const rateLimiterRef = useRef(new RateLimiter(3, 10000));

  // Get curriculum data from form
  const curriculum = form.watch('curriculum');
  const chapters = curriculum?.chapters || [];

  // Upload state manager with race condition protection
  const uploadManager: UploadManager = {
    lessonUploads,

    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
    startUpload: async (lessonId: string, file: File) => {
      // Prevent duplicate uploads for same lesson
      if (
        lessonUploads.get(lessonId)?.status === 'uploading' ||
        lessonUploads.get(lessonId)?.status === 'preparing' ||
        pendingRequestsRef.current.has(lessonId)
      ) {
        return;
      }

      // Check rate limit before proceeding
      if (!rateLimiterRef.current.canMakeRequest()) {
        const waitTime = rateLimiterRef.current.getTimeUntilNextRequest();
        const waitSeconds = Math.ceil(waitTime / 1000);
        throw new Error(
          `Rate limit exceeded. Please wait ${waitSeconds} seconds before trying again.`
        );
      }

      // Add to pending requests to prevent duplicates
      pendingRequestsRef.current.add(lessonId);

      // Create abort controller for this upload
      const abortController = new AbortController();
      activeUploadsRef.current.set(lessonId, abortController);

      // Set preparing state IMMEDIATELY
      setLessonUploads(
        (prev) =>
          new Map(
            prev.set(lessonId, {
              status: 'preparing',
              progress: 0,
              fileName: file.name,
            })
          )
      );

      try {
        // Step 1: Create video asset with timeout protection
        const assetResponse = (await Promise.race([
          createLessonVideoAsset({
            lessonId,
            fileName: file.name,
            mimeType: file.type,
            fileSizeBytes: file.size,
          }),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('API request timeout')), 15000)
          ),
        ])) as Awaited<ReturnType<typeof createLessonVideoAsset>>;

        if (!assetResponse.success || !assetResponse.data) {
          // Handle specific backend error responses
          let errorMessage = assetResponse.error || 'Failed to prepare upload';

          if (assetResponse.status === 429) {
            errorMessage =
              'Server is busy. Please wait a moment and try again.';
          } else if (assetResponse.status === 500) {
            errorMessage = 'Server error. Please try again in a few moments.';
          }

          throw new Error(errorMessage);
        }

        const { assetId, uploadUrl } = assetResponse.data;

        // Update to uploading state immediately
        setLessonUploads(
          (prev) =>
            new Map(
              prev.set(lessonId, {
                status: 'uploading',
                progress: 0,
                assetId,
                fileName: file.name,
              })
            )
        );

        // Update lesson content immediately for UI feedback
        handleLessonContentUpdate(lessonId, {
          contentType: 'VIDEO',
          mediaAssetId: assetId,
          processingStatus: 'PENDING',
        });

        // Step 2: Upload to S3 with progress tracking
        const xhr = new XMLHttpRequest();

        return new Promise<void>((resolve, reject) => {
          xhr.upload.addEventListener('progress', (event) => {
            if (event.lengthComputable) {
              const progress = (event.loaded / event.total) * 100;
              uploadManager.updateUploadProgress(lessonId, progress);
            }
          });

          xhr.addEventListener('load', () => {
            if (xhr.status === 200) {
              // Set processing state immediately
              setLessonUploads(
                (prev) =>
                  new Map(
                    prev.set(lessonId, {
                      status: 'processing',
                      progress: 100,
                      assetId,
                      fileName: file.name,
                    })
                  )
              );

              // Update lesson to processing immediately
              handleLessonContentUpdate(lessonId, {
                contentType: 'VIDEO',
                mediaAssetId: assetId,
                processingStatus: 'PROCESSING',
              });

              activeUploadsRef.current.delete(lessonId);
              pendingRequestsRef.current.delete(lessonId);
              resolve();
            } else {
              reject(new Error(`Upload failed with status ${xhr.status}`));
            }
          });

          xhr.addEventListener('error', () => {
            reject(new Error('Upload failed'));
          });

          xhr.addEventListener('abort', () => {
            reject(new Error('Upload cancelled'));
          });

          // Handle abort signal
          abortController.signal.addEventListener('abort', () => {
            xhr.abort();
          });

          xhr.open('PUT', uploadUrl);
          xhr.send(file);
        });
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Upload failed';
        uploadManager.setUploadError(lessonId, errorMessage);
        activeUploadsRef.current.delete(lessonId);
        pendingRequestsRef.current.delete(lessonId);
        throw error;
      }
    },

    cancelUpload: (lessonId: string) => {
      const controller = activeUploadsRef.current.get(lessonId);
      if (controller) {
        controller.abort();
        activeUploadsRef.current.delete(lessonId);
      }
      pendingRequestsRef.current.delete(lessonId);
      uploadManager.clearUpload(lessonId);
      handleLessonContentUpdate(lessonId, undefined);
    },

    getUploadState: (lessonId: string) => {
      return lessonUploads.get(lessonId) || { status: 'idle', progress: 0 };
    },

    updateUploadProgress: (lessonId: string, progress: number) => {
      setLessonUploads((prev) => {
        const current = prev.get(lessonId);
        if (current) {
          return new Map(prev.set(lessonId, { ...current, progress }));
        }
        return prev;
      });
    },

    setUploadError: (lessonId: string, error: string) => {
      setLessonUploads(
        (prev) =>
          new Map(
            prev.set(lessonId, {
              status: 'error',
              progress: 0,
              error,
            })
          )
      );
    },

    setUploadSuccess: (lessonId: string, assetId: string) => {
      setLessonUploads(
        (prev) =>
          new Map(
            prev.set(lessonId, {
              status: 'success',
              progress: 100,
              assetId,
            })
          )
      );
    },

    clearUpload: (lessonId: string) => {
      setLessonUploads((prev) => {
        const newMap = new Map(prev);
        newMap.delete(lessonId);
        return newMap;
      });
    },
  };

  // Chapter expansion toggle
  const toggleChapter = useCallback(
    (chapterId: string) => {
      const newExpanded = new Set(expandedChapters);
      if (newExpanded.has(chapterId)) {
        newExpanded.delete(chapterId);
      } else {
        newExpanded.add(chapterId);
      }
      setExpandedChapters(newExpanded);
    },
    [expandedChapters]
  );

  // Handle lesson selection from sidebar with immediate state sync
  const handleLessonSelect = useCallback((chapter: Chapter, lesson: Lesson) => {
    // Immediate state update to prevent lag
    setSelectedChapter(chapter);
    setSelectedLesson(lesson);
  }, []);

  // Clear selection
  const clearSelection = useCallback(() => {
    setSelectedChapter(null);
    setSelectedLesson(null);
  }, []);

  // Auto-select first lesson if none selected
  useEffect(() => {
    if (!selectedLesson && chapters.length > 0) {
      const firstChapter = chapters[0];
      const firstLesson = firstChapter?.lessons?.[0];
      if (firstChapter && firstLesson) {
        setSelectedChapter(firstChapter);
        setSelectedLesson(firstLesson);
        setExpandedChapters(new Set([firstChapter.id || 'chapter-0']));
      }
    }
  }, [selectedLesson, chapters]);

  // Handle lesson content updates - directly update form
  const handleLessonContentUpdate = useCallback(
    (lessonId: string, content: Lesson['content'] | undefined) => {
      const currentData = form.getValues();

      // Find and update the lesson in the form data
      const updatedChapters = currentData.curriculum.chapters.map(
        (chapter) => ({
          ...chapter,
          lessons: chapter.lessons.map((lesson) =>
            lesson.id === lessonId ? { ...lesson, content } : lesson
          ),
        })
      );

      form.setValue('curriculum.chapters', updatedChapters, {
        shouldDirty: true,
        shouldValidate: false,
      });

      // Update selected lesson state if it's the one being changed
      if (selectedLesson?.id === lessonId) {
        setSelectedLesson((prev) => (prev ? { ...prev, content } : null));
      }
    },
    [form, selectedLesson?.id]
  );

  // Handle lesson resource updates - directly update form
  const handleLessonResourceUpdate = useCallback(
    (lessonId: string, resources: Lesson['resources']) => {
      const currentData = form.getValues();

      // Find and update the lesson in the form data
      const updatedChapters = currentData.curriculum.chapters.map(
        (chapter) => ({
          ...chapter,
          lessons: chapter.lessons.map((lesson) =>
            lesson.id === lessonId ? { ...lesson, resources } : lesson
          ),
        })
      );

      form.setValue('curriculum.chapters', updatedChapters, {
        shouldDirty: true,
        shouldValidate: false,
      });

      // Update selected lesson state if it's the one being changed
      if (selectedLesson?.id === lessonId) {
        setSelectedLesson((prev) => (prev ? { ...prev, resources } : null));
      }
    },
    [form, selectedLesson?.id]
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      // Cancel all active uploads on component unmount
      activeUploadsRef.current.forEach((controller) => {
        controller.abort();
      });
      activeUploadsRef.current.clear();
      pendingRequestsRef.current.clear();
    };
  }, []);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
      {/* Left Sidebar - Course Structure */}
      <div className="lg:col-span-1">
        <CourseStructureSidebar
          chapters={chapters}
          expandedChapters={expandedChapters}
          selectedLesson={selectedLesson}
          uploadManager={uploadManager}
          onToggleChapter={toggleChapter}
          onSelectLesson={handleLessonSelect}
        />
      </div>

      {/* Main Content Area */}
      <div className="lg:col-span-2">
        <LessonContentUpload
          selectedChapter={selectedChapter}
          selectedLesson={selectedLesson}
          uploadManager={uploadManager}
          onClearSelection={clearSelection}
          onLessonContentUpdate={handleLessonContentUpdate}
          onLessonResourcesUpdate={handleLessonResourceUpdate}
        />
      </div>
    </div>
  );
};

export default ContentUploadStep;
