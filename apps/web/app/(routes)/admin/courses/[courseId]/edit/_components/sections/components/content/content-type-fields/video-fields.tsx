'use client';

import { FileUpload } from '@/components/upload/file-upload';
import { Card } from '@learnify/design-system/components/ui/card';
import { Label } from '@learnify/design-system/components/ui/label';
import {
  AssetPurpose,
  type Content,
  ContentType,
  type SupportedFileType,
  type ValidFileExtension,
} from '@learnify/types';
import { useCallback, useState } from 'react';

interface VideoFieldsProps {
  content: Content;
  onUpdate: (updates: Partial<Content>) => void;
}

const validationRules = {
  maxSize: 500 * 1024 * 1024, // 500MB
  acceptedTypes: ['video/mp4', 'video/webm'] as SupportedFileType[],
  acceptedExtensions: ['mp4', 'webm'] as ValidFileExtension[],
};

export function VideoFields({ content, onUpdate }: VideoFieldsProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleUploadComplete = useCallback(
    (assetId: string, metadata?: { duration?: number | null }) => {
      try {
        setIsUploading(true);
        setUploadError(null);
        onUpdate({
          type: ContentType.VIDEO,
          videoId: assetId,
          duration: metadata?.duration ? Math.round(metadata.duration) : 0,
        });
      } catch (error) {
        setUploadError(
          error instanceof Error ? error.message : 'Upload failed'
        );
      } finally {
        setIsUploading(false);
      }
    },
    [onUpdate]
  );

  const handleUploadError = useCallback((error: string) => {
    setUploadError(error);
    setIsUploading(false);
  }, []);

  if (content.type !== ContentType.VIDEO) return null;

  return (
    <Card className="p-4">
      <div className="flex flex-col space-y-2">
        <Label className="font-medium text-sm">Course Video</Label>
        <div className="relative w-full max-w-md">
          <FileUpload
            validationRules={validationRules}
            purpose={AssetPurpose.COURSE_CHAPTER}
            type="video"
            onUploadComplete={handleUploadComplete}
            onUploadError={handleUploadError}
            disabled={isUploading}
            assetId={content.videoId}
          />
          {uploadError && (
            <p className="mt-2 text-destructive text-sm">{uploadError}</p>
          )}
        </div>
      </div>
    </Card>
  );
}
