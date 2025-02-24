'use client';

import { UploadCloud, X } from 'lucide-react';
import Image from 'next/image';
import { useCallback, useRef, useState } from 'react';
import type * as React from 'react';

interface ImageUploadProps {
  defaultImage?: string;
  onChange: (files: FileList | null) => void;
  error?: string;
  size?: 'sm' | 'md' | 'lg';
  shape?: 'circle' | 'square';
  allowRemove?: boolean;
  label?: string;
  className?: string;
}

export const ImageUpload: React.FC<ImageUploadProps> = ({
  defaultImage,
  onChange,
  error,
  size = 'md',
  shape = 'circle',
  allowRemove = true,
  label = 'Upload Image',
  className = '',
}) => {
  const [preview, setPreview] = useState<string | undefined>(defaultImage);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Size mappings
  const sizeMap = {
    sm: 'h-16 w-16',
    md: 'h-24 w-24',
    lg: 'h-32 w-32',
  };

  const containerSize = sizeMap[size];
  const borderRadius = shape === 'circle' ? 'rounded-full' : 'rounded-lg';

  const handleFileChange = useCallback(
    (files: FileList | null) => {
      if (!files || files.length === 0) return;

      onChange(files);

      const reader = new FileReader();
      reader.onload = () => setPreview(reader.result as string);
      reader.readAsDataURL(files[0]);
    },
    [onChange]
  );

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    handleFileChange(event.target.files);
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setPreview(undefined);
    onChange(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className={`relative flex flex-col gap-2 ${className}`}>
      {/* biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
      {label && <label className="mb-1 font-medium text-sm">{label}</label>}

      {/* biome-ignore lint/nursery/noStaticElementInteractions: <explanation> */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: <explanation> */}
      <div
        className={`relative flex ${containerSize} cursor-pointer items-center justify-center overflow-hidden ${borderRadius} border-2 border-dashed transition-all ${
          isDragging
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 bg-gray-50 hover:border-gray-400'
        } ${error ? 'border-red-500' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          handleFileChange(e.dataTransfer.files);
          setIsDragging(false);
        }}
        onClick={() => fileInputRef.current?.click()}
      >
        {preview ? (
          <div className="group relative h-full w-full">
            <Image src={preview} alt="Preview" fill className="object-cover" />

            {allowRemove && (
              <button
                type="button"
                onClick={handleRemove}
                className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 text-white opacity-0 transition-opacity hover:bg-black/70 group-hover:opacity-100"
                aria-label="Remove image"
              >
                <X size={24} />
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-2 text-center">
            <UploadCloud
              size={size === 'sm' ? 16 : size === 'md' ? 24 : 32}
              className="mb-1 text-gray-400"
            />
            <span className="text-gray-500 text-xs">
              {isDragging ? 'Drop here' : 'Click or drag'}
            </span>
          </div>
        )}

        <input
          type="file"
          ref={fileInputRef}
          onChange={handleInputChange}
          className="hidden"
          accept="image/jpeg, image/png, image/jpg"
        />
      </div>

      {error && <p className="mt-1 text-red-500 text-xs">{error}</p>}
    </div>
  );
};
