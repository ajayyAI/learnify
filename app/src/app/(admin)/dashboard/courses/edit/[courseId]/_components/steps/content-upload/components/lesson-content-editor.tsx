'use client';

import { Badge } from '@/components/ui/badge';
import {
  Card,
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
import { DocumentEditor } from './document-editor';
import { EmptyState } from './empty-state';
import { ResourceManager } from './resource-manager';
import { VideoUploader } from './video-uploader';

interface LessonContentEditorProps {
  selectedChapter: Chapter | null;
  selectedLesson: Lesson | null;
  courseId: string;
  onContentUpdate: (content: Lesson['content']) => void;
  onResourcesUpdate: (resources: LessonResource[]) => void;
}

export function LessonContentEditor({
  selectedLesson,
  courseId,
  onContentUpdate,
  onResourcesUpdate,
}: LessonContentEditorProps) {
  if (!selectedLesson) {
    return <EmptyState />;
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
          courseId={courseId}
          onContentUpdate={onContentUpdate}
        />
      ) : (
        <DocumentEditor
          lesson={selectedLesson}
          onContentUpdate={onContentUpdate}
        />
      )}

      {/* Resources */}
      {selectedLesson.id && (
        <ResourceManager
          lessonId={selectedLesson.id}
          initialResources={selectedLesson.resources || []}
          onResourcesUpdate={onResourcesUpdate}
        />
      )}
    </div>
  );
}
