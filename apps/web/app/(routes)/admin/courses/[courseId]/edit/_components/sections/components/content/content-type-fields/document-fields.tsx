'use client';

import { AssetPreview } from '@/components/upload/asset-preview';
import { FileUpload } from '@/components/upload/file-upload';
import { Button } from '@learnify/design-system/components/ui/button';
import { Card } from '@learnify/design-system/components/ui/card';
import { Label } from '@learnify/design-system/components/ui/label';
import { ScrollArea } from '@learnify/design-system/components/ui/scroll-area';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import type { Content, DocumentContent } from '@learnify/types';
import {
  AssetPurpose,
  ContentType,
  FILE_VALIDATION_RULES,
} from '@learnify/types';
import { Plus, Trash2 } from 'lucide-react';
import { useCallback, useState } from 'react';

interface DocumentFieldsProps {
  content: Content;
  onUpdate: (updates: Partial<DocumentContent>) => void;
}

export function DocumentFields({ content, onUpdate }: DocumentFieldsProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleUploadComplete = useCallback(
    (assetId: string) => {
      try {
        setIsUploading(true);
        setUploadError(null);

        // Get current attachments or empty array
        const currentAttachments =
          (content as DocumentContent)?.content?.attachments || [];

        // Add new assetId if not already present and limit to 5
        if (
          !currentAttachments.includes(assetId) &&
          currentAttachments.length < 5
        ) {
          onUpdate({
            content: {
              text: documentContent.content?.text,
              attachments: [...currentAttachments, assetId],
            },
          });
        }
      } catch (error) {
        setUploadError(
          error instanceof Error ? error.message : 'Upload failed'
        );
      } finally {
        setIsUploading(false);
      }
    },
    [onUpdate, content]
  );

  const handleRemoveDocument = useCallback(
    (assetId: string) => {
      const currentAttachments =
        (content as DocumentContent)?.content?.attachments || [];
      onUpdate({
        content: {
          text: documentContent.content?.text,
          attachments: currentAttachments.filter((id) => id !== assetId),
        },
      });
    },
    [onUpdate, content]
  );

  const handleUploadError = useCallback((error: string) => {
    setUploadError(error);
    setIsUploading(false);
  }, []);

  if (content.type !== ContentType.DOCUMENT) return null;
  const documentContent = content as DocumentContent;
  const attachments = documentContent.content?.attachments || [];
  const canAddMore = attachments.length < 5;

  return (
    <Card className="p-4">
      <div className="space-y-4">
        <div className="space-y-2">
          <Label className="font-medium text-sm">Document Content</Label>
          <Textarea
            value={documentContent.content?.text || ''}
            onChange={(e) => onUpdate({ content: { text: e.target.value } })}
            placeholder="Enter document content or description"
            className="min-h-[120px] resize-none border-input bg-transparent text-sm shadow-sm focus-visible:ring-0"
          />
        </div>

        <div className="space-y-2">
          <Label className="font-medium text-sm">Documents</Label>

          {/* Existing Documents */}
          <ScrollArea className="w-full" type="always">
            <div className="flex gap-2 pr-2 pb-2">
              {attachments.map((assetId) => (
                <div key={assetId} className="relative w-[200px] flex-shrink-0">
                  <div className="rounded-md border bg-muted/5 p-2">
                    <AssetPreview
                      assetId={assetId}
                      type="document"
                      onError={() => handleRemoveDocument(assetId)}
                      className="aspect-[3/1]"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveDocument(assetId)}
                    className="absolute top-2 right-1 h-6 w-6 rounded-full p-0 shadow-sm hover:bg-gray-700"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              ))}

              {/* Add New Document Button */}
              {canAddMore && (
                <div className="w-[200px] flex-shrink-0">
                  <FileUpload
                    validationRules={FILE_VALIDATION_RULES.COURSE_DOCUMENT}
                    purpose={AssetPurpose.COURSE_DOCUMENT}
                    type="document"
                    onUploadComplete={handleUploadComplete}
                    onUploadError={handleUploadError}
                    disabled={isUploading}
                    className="h-full w-full"
                  >
                    <Button
                      type="button"
                      variant="outline"
                      className="h-full min-h-[60px] w-full"
                      disabled={isUploading}
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Add Document
                      <span className="ml-1 text-muted-foreground text-xs">
                        ({5 - attachments.length} left)
                      </span>
                    </Button>
                  </FileUpload>
                </div>
              )}
            </div>
          </ScrollArea>

          {uploadError && (
            <p className="mt-2 text-destructive text-sm">{uploadError}</p>
          )}

          {attachments.length > 0 && (
            <p className="mt-2 text-muted-foreground text-xs">
              * Click on a document to view or download it
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}
