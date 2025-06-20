'use client';

import { Button } from '@/components/ui/button';
import {
  AlertCircle,
  Image as ImageIcon,
  Lightbulb,
  Trash2,
  Upload,
} from 'lucide-react';
import Image from 'next/image';
import type React from 'react';
import { useRef, useState } from 'react';

interface CourseThumbnailUploadProps {
  onThumbnailChange: (file: File | null, preview: string | null) => void;
  preview: string | null;
  existingThumbnailUrl?: string | null;
}

const CourseThumbnailUpload: React.FC<CourseThumbnailUploadProps> = ({
  onThumbnailChange,
  preview,
  existingThumbnailUrl,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const displayPreview = preview || existingThumbnailUrl;

  const handleFileSelect = (file: File) => {
    setUploadError('');

    if (!file.type.startsWith('image/')) {
      setUploadError('Please select an image file (JPG, PNG, WebP).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Image size must be less than 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      onThumbnailChange(file, e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileSelect(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileSelect(file);
  };

  const handleRemoveImage = () => {
    onThumbnailChange(null, null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="sticky top-24 rounded-lg border bg-card p-6">
      <div className="mb-6 flex items-center space-x-2">
        <ImageIcon size={20} className="text-primary" />
        <h3 className="font-semibold text-lg">Course Thumbnail</h3>
      </div>

      {displayPreview ? (
        <div className="space-y-4">
          <div className="group relative">
            <Image
              src={displayPreview}
              alt="Course thumbnail preview"
              width={1280}
              height={720}
              className="h-48 w-full rounded-lg object-cover"
            />
            <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/60 opacity-0 transition-opacity group-hover:opacity-100">
              <Button
                type="button"
                variant="destructive"
                size="icon"
                onClick={handleRemoveImage}
              >
                <Trash2 size={16} />
              </Button>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => fileInputRef.current?.click()}
          >
            Change Image
          </Button>
        </div>
      ) : (
        <div
          className={`cursor-pointer rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
            isDragOver
              ? 'border-primary bg-accent'
              : 'border-input hover:border-primary/50'
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <div className="flex flex-col items-center space-y-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <Upload size={24} className="text-primary" />
            </div>
            <div>
              <p className="mb-1 font-medium">Upload course thumbnail</p>
              <p className="text-muted-foreground text-sm">
                Drag and drop or click to browse
              </p>
            </div>
          </div>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileInputChange}
        className="hidden"
      />

      {uploadError && (
        <div className="mt-3 flex items-center space-x-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3">
          <AlertCircle size={14} className="text-destructive" />
          <p className="text-destructive text-sm">{uploadError}</p>
        </div>
      )}

      <div className="mt-6 rounded-lg border bg-background p-4">
        <h4 className="mb-2 font-medium text-sm">Image Guidelines</h4>
        <ul className="list-inside list-disc space-y-1 text-muted-foreground text-xs">
          <li>Recommended size: 1280x720 pixels (16:9)</li>
          <li>File formats: JPG, PNG, WebP</li>
          <li>Maximum file size: 5MB</li>
        </ul>
      </div>

      <div className="mt-4 rounded-lg border bg-accent/50 p-4">
        <div className="flex items-start space-x-2">
          <Lightbulb size={16} className="mt-0.5 text-yellow-500" />
          <div>
            <h4 className="mb-1 font-medium text-sm text-yellow-600">
              Pro Tip
            </h4>
            <p className="text-muted-foreground text-xs">
              Use bright, high-contrast images to attract more students.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CourseThumbnailUpload;
