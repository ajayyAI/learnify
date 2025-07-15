'use client';

import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type {
  Chapter,
  Lesson,
  LessonResource,
} from '@/hooks/course-form/schema';
import { File as FileIcon, Video } from 'lucide-react';
import type React from 'react';
import type { VideoUploadState } from '../hooks/use-video-upload-service';
import { DocumentEditor } from './document-editor';
import { ResourceManager } from './resource-manager';
import { VideoUploader } from './video-uploader';

interface LessonContentEditorProps {
  selectedChapter: Chapter | null;
  selectedLesson: Lesson | null;
  uploadState: VideoUploadState;
  onUpload: (file: File) => Promise<void>;
  onCancel: () => void;
  onRetry: () => void;
  onContentUpdate: (content: Lesson['content']) => void;
  onResourcesUpdate: (resources: LessonResource[]) => void;
}

export const LessonContentEditor: React.FC<LessonContentEditorProps> = ({
  selectedLesson,
  uploadState,
  onUpload,
  onCancel,
  onRetry,
  onContentUpdate,
  onResourcesUpdate,
}) => {
  if (!selectedLesson) {
    return (
      <div className="space-y-6">
        <Card className="border-2 border-dashed">
          <CardHeader className="text-center">
            <CardTitle className="text-xl">Upload Course Content</CardTitle>
            <CardDescription>
              Select a lesson from the course structure to upload its content
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <Card>
                <CardHeader className="pb-4">
                  <div className="flex items-center space-x-3">
                    <div className="rounded-lg bg-muted p-2">
                      <Video size={24} className="text-muted-foreground" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">Video Lessons</CardTitle>
                      <CardDescription>
                        Upload videos with automatic processing
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
              </Card>

              <Card>
                <CardHeader className="pb-4">
                  <div className="flex items-center space-x-3">
                    <div className="rounded-lg bg-muted p-2">
                      <FileIcon size={24} className="text-muted-foreground" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">Article Lessons</CardTitle>
                      <CardDescription>
                        Create rich text content with formatting
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Lesson Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-3">
            <Badge variant="outline" className="flex items-center space-x-1">
              {selectedLesson.contentType === 'VIDEO' ? (
                <Video size={14} />
              ) : (
                <FileIcon size={14} />
              )}
              <span>{selectedLesson.contentType}</span>
            </Badge>
            <div>
              <CardTitle>{selectedLesson.title}</CardTitle>
              {selectedLesson.description && (
                <CardDescription className="mt-1">
                  {selectedLesson.description}
                </CardDescription>
              )}
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Content Editor */}
      {selectedLesson.contentType === 'VIDEO' ? (
        <VideoUploader
          lesson={selectedLesson}
          uploadState={uploadState}
          onUpload={onUpload}
          onCancel={onCancel}
          onRetry={onRetry}
          onContentUpdate={onContentUpdate}
        />
      ) : (
        <DocumentEditor
          lesson={selectedLesson}
          onContentUpdate={onContentUpdate}
        />
      )}

      {/* Resources */}
      <ResourceManager
        lessonId={selectedLesson.id || ''}
        initialResources={selectedLesson.resources || []}
        onResourcesUpdate={onResourcesUpdate}
      />
    </div>
  );
};
