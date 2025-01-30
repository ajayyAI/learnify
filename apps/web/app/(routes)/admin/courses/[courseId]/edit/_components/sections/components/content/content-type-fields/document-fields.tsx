'use client';

import { FileUpload } from '@/components/upload/file-upload';
import { Card } from '@learnify/design-system/components/ui/card';
import { Label } from '@learnify/design-system/components/ui/label';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import {
  AssetPurpose,
  type Content,
  ContentType,
  type SupportedFileType,
  type ValidFileExtension,
} from '@learnify/types';
import { useCallback, useState } from 'react';

interface DocumentFieldsProps {
  content: Content;
  onUpdate: (updates: Partial<Content>) => void;
}

const validationRules = {
  maxSize: 50 * 1024 * 1024, // 50MB
  acceptedTypes: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ] as unknown as SupportedFileType[],
  acceptedExtensions: ['pdf', 'doc', 'docx'] as unknown as ValidFileExtension[],
};

export function DocumentFields({ content, onUpdate }: DocumentFieldsProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleUploadComplete = useCallback(
    (assetId: string) => {
      try {
        setIsUploading(true);
        setUploadError(null);
        onUpdate({
          type: ContentType.DOCUMENT,
          attachments: [assetId],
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

  if (content.type !== ContentType.DOCUMENT) return null;

  return (
    <Card className="p-4">
      <div className="space-y-4">
        <div className="space-y-2">
          <Label className="font-medium text-sm">Document Content</Label>
          <Textarea
            value={content.content || ''}
            onChange={(e) => onUpdate({ content: e.target.value })}
            placeholder="Enter document content or description"
            className="min-h-[120px] resize-none border-input bg-transparent text-sm shadow-sm focus-visible:ring-0"
          />
        </div>

        <div className="flex flex-col space-y-2">
          <Label className="font-medium text-sm">Upload Document</Label>
          <div className="relative w-full max-w-md">
            <FileUpload
              validationRules={validationRules}
              purpose={AssetPurpose.COURSE_CHAPTER}
              type="document"
              onUploadComplete={handleUploadComplete}
              onUploadError={handleUploadError}
              disabled={isUploading}
              assetId={content.attachments?.[0]}
            />
            {uploadError && (
              <p className="mt-2 text-destructive text-sm">{uploadError}</p>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
