'use client';

import { FileUpload } from '@/components/upload/file-upload';
import { Button } from '@learnify/design-system/components/ui/button';
import { Card } from '@learnify/design-system/components/ui/card';
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@learnify/design-system/components/ui/hover-card';
import { Label } from '@learnify/design-system/components/ui/label';
import type { Content, VideoContentFields } from '@learnify/types';
import {
  AssetPurpose,
  ContentType,
  FILE_VALIDATION_RULES,
} from '@learnify/types';
import { InfoIcon, Loader2 as Loader2Icon } from 'lucide-react';
import { useCallback, useState } from 'react';

interface VideoFieldsProps {
  content: Content;
  onUpdate: (updates: Partial<VideoContentFields>) => void;
}

export function VideoFields({ content, onUpdate }: VideoFieldsProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // This handler remains unchanged from your previous implementation.
  const handleUploadComplete = useCallback(
    (assetId: string, metadata?: { duration?: number | null }) => {
      try {
        setIsUploading(true);
        setUploadError(null);
        // Call onUpdate with the new video asset id and duration.
        onUpdate({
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
  const videoContent = content as unknown as VideoContentFields;

  return (
    <Card className="p-4">
      <div className="space-y-6">
        <div className="flex items-start gap-4">
          <div className="flex-1 space-y-4">
            <div className="flex items-center gap-2">
              <Label className="font-medium">Course Video</Label>
              <HoverCard openDelay={200}>
                <HoverCardTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-5 w-5 rounded-full"
                  >
                    <InfoIcon className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </HoverCardTrigger>
                <HoverCardContent className="w-80" align="start" side="right">
                  <div className="space-y-2">
                    <h4 className="font-medium">Video Requirements</h4>
                    <div className="text-muted-foreground text-sm">
                      <p className="mb-2">
                        Ensure your video meets these requirements:
                      </p>
                      <ul className="list-disc space-y-1 pl-4">
                        <li>Supported formats: MP4, WebM</li>
                        <li>Maximum file size: 500MB</li>
                        <li>Recommended resolution: 1080p</li>
                        <li>Aspect ratio: 16:9</li>
                      </ul>
                    </div>
                  </div>
                </HoverCardContent>
              </HoverCard>
            </div>
            <p className="text-muted-foreground text-sm">
              Upload your course video in MP4 or WebM format
            </p>
            {uploadError && (
              <p className="mt-2 text-destructive text-sm">{uploadError}</p>
            )}
            {isUploading && (
              <div className="flex items-center gap-2 text-muted-foreground text-sm">
                <Loader2Icon className="h-4 w-4 animate-spin" />
                <span>Processing video...</span>
              </div>
            )}
          </div>
          <div className="relative w-1/3">
            <FileUpload
              validationRules={FILE_VALIDATION_RULES.COURSE_CHAPTER}
              purpose={AssetPurpose.COURSE_CHAPTER}
              type="video"
              onUploadComplete={handleUploadComplete}
              onUploadError={handleUploadError}
              disabled={isUploading}
              assetId={videoContent.videoId}
            />
          </div>
        </div>
      </div>
    </Card>
  );
}
