'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Slider } from '@/components/ui/slider';
import { toast } from '@/components/ui/sonner';
import { Loader2 } from 'lucide-react';
import { type FC, useCallback, useState } from 'react';
import Cropper, { type Area } from 'react-easy-crop';

export interface ImageCropperProps {
  /**
   * Source URL of the image to crop
   */
  src: string;

  /**
   * Original file object
   */
  originalFile: File;

  /**
   * Optional note to display below the cropper
   */
  note?: string;

  /**
   * Aspect ratio for the crop (width/height)
   * Example: 16/9, 1/1, 4/3
   */
  aspect: number;

  /**
   * Target width for the output image in pixels
   * @default 1280
   */
  targetWidth?: number;

  /**
   * Target height for the output image in pixels
   * @default 720
   */
  targetHeight?: number;

  /**
   * Output image format
   * @default 'webp'
   */
  outputFormat?: 'webp' | 'jpeg' | 'png';

  /**
   * Quality of the output image (0-1)
   * @default 0.85
   */
  quality?: number;

  /**
   * Fallback quality if the image is too large (0-1)
   * @default 0.75
   */
  fallbackQuality?: number;

  /**
   * Maximum file size in bytes before using fallback quality
   * @default 1048576 (1MB)
   */
  maxSizeBytes?: number;

  /**
   * Dialog title
   * @default 'Crop Image'
   */
  title?: string;

  /**
   * Dialog description
   * @default 'Crop your image to the desired size.'
   */
  description?: string;

  /**
   * Cancel button text
   * @default 'Cancel'
   */
  cancelText?: string;

  /**
   * Confirm button text
   * @default 'Crop & Save'
   */
  confirmText?: string;

  /**
   * Processing text shown during image processing
   * @default 'Processing...'
   */
  processingText?: string;

  /**
   * Callback when cropping is cancelled
   */
  onCancel: () => void;

  /**
   * Callback when cropping is completed with the cropped file
   */
  onComplete: (file: File) => void;
}

/**
 * Creates an image element from a URL
 */
async function createImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', (error) => reject(error));
    image.setAttribute('crossOrigin', 'anonymous');
    image.src = url;
  });
}

/**
 * Gets a cropped image from the source image and crop area with optimized compression
 */
async function getCroppedImg(
  imageSrc: string,
  pixelCrop: Area,
  options: {
    targetWidth: number;
    targetHeight: number;
    outputFormat: string;
    quality: number;
    fallbackQuality: number;
    maxSizeBytes: number;
  }
): Promise<Blob> {
  try {
    const {
      targetWidth,
      targetHeight,
      outputFormat,
      quality,
      fallbackQuality,
      maxSizeBytes,
    } = options;

    const image = await createImage(imageSrc);

    // Create a canvas for the cropped area
    const cropCanvas = document.createElement('canvas');
    cropCanvas.width = pixelCrop.width;
    cropCanvas.height = pixelCrop.height;
    const cropCtx = cropCanvas.getContext('2d');

    if (!cropCtx) throw new Error('Canvas context not available');

    // Apply high-quality image smoothing
    cropCtx.imageSmoothingEnabled = true;
    cropCtx.imageSmoothingQuality = 'high';
    cropCtx.drawImage(
      image,
      pixelCrop.x,
      pixelCrop.y,
      pixelCrop.width,
      pixelCrop.height,
      0,
      0,
      pixelCrop.width,
      pixelCrop.height
    );

    // Create a canvas for the resized image
    const resizeCanvas = document.createElement('canvas');
    resizeCanvas.width = targetWidth;
    resizeCanvas.height = targetHeight;
    const resizeCtx = resizeCanvas.getContext('2d', { alpha: false }); // Disable alpha for better performance

    if (!resizeCtx) throw new Error('Resize canvas context not available');

    // Apply high-quality image smoothing
    resizeCtx.imageSmoothingEnabled = true;
    resizeCtx.imageSmoothingQuality = 'high';

    // Fill with white background for better WebP compression
    if (outputFormat === 'webp') {
      resizeCtx.fillStyle = '#FFFFFF';
      resizeCtx.fillRect(0, 0, targetWidth, targetHeight);
    }

    resizeCtx.drawImage(
      cropCanvas,
      0,
      0,
      cropCanvas.width,
      cropCanvas.height,
      0,
      0,
      targetWidth,
      targetHeight
    );

    // Convert to the specified format with the specified quality
    const mimeType = `image/${outputFormat}`;

    // Use progressive compression attempts to get optimal file size
    return new Promise<Blob>((resolve, reject) => {
      try {
        // First attempt with specified quality
        resizeCanvas.toBlob(
          (blob) => {
            if (blob) {
              // If the blob is too large, try with lower quality
              if (blob.size > maxSizeBytes) {
                // Try with fallback quality
                resizeCanvas.toBlob(
                  (mediumBlob) => {
                    if (!mediumBlob) {
                      reject(new Error('Failed to optimize image'));
                      return;
                    }

                    // If still too large, try with even lower quality
                    if (mediumBlob.size > maxSizeBytes) {
                      const lowestQuality = Math.max(
                        0.5,
                        fallbackQuality - 0.2
                      );
                      resizeCanvas.toBlob(
                        (smallestBlob) => {
                          if (smallestBlob) resolve(smallestBlob);
                          else resolve(mediumBlob); // Use the medium quality if lowest fails
                        },
                        mimeType,
                        lowestQuality
                      );
                    } else {
                      resolve(mediumBlob);
                    }
                  },
                  mimeType,
                  fallbackQuality
                );
              } else {
                resolve(blob);
              }
            } else {
              reject(new Error('Canvas is empty'));
            }
          },
          mimeType,
          quality
        );
      } catch (error) {
        reject(
          new Error(
            `Failed to create blob from canvas: ${error instanceof Error ? error.message : String(error)}`
          )
        );
      }
    });
  } catch (error) {
    throw new Error(
      `Error cropping image: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

/**
 * A reusable image cropper component that can be used in different areas with different sizes
 */
export const ImageCropper: FC<ImageCropperProps> = ({
  src,
  originalFile,
  aspect,
  targetWidth = 1280,
  targetHeight = 720,
  outputFormat = 'webp',
  quality = 0.85,
  fallbackQuality = 0.75,
  maxSizeBytes = 1 * 1024 * 1024, // 1MB
  title = 'Crop Image',
  description = 'Crop your image to the desired size.',
  cancelText = 'Cancel',
  confirmText = 'Crop & Save',
  processingText = 'Processing...',
  onCancel,
  onComplete,
  note,
}) => {
  const [crop, setCrop] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState<number>(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const onCropComplete = useCallback((_cropArea: unknown, pixelCrop: Area) => {
    setCroppedAreaPixels(pixelCrop);
  }, []);

  const handleCrop = async () => {
    if (!croppedAreaPixels) {
      toast.error('Please complete the cropping process first');
      return;
    }

    try {
      setIsProcessing(true);

      const blob = await getCroppedImg(src, croppedAreaPixels, {
        targetWidth,
        targetHeight,
        outputFormat,
        quality,
        fallbackQuality,
        maxSizeBytes,
      });

      // Determine the new file extension based on the output format
      const fileExtension = outputFormat === 'jpeg' ? 'jpg' : outputFormat;

      // Create the new filename
      const fileNameBase =
        originalFile.name.substring(0, originalFile.name.lastIndexOf('.')) ||
        originalFile.name;
      const newFileName = `${fileNameBase}.${fileExtension}`;

      // Create a new file with the cropped image
      const file = new File([blob], newFileName, {
        type: `image/${outputFormat}`,
        lastModified: Date.now(),
      });

      onComplete(file);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Failed to crop image'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="relative h-[400px] w-full bg-gray-200">
          <Cropper
            image={src}
            crop={crop}
            zoom={zoom}
            aspect={aspect}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
            objectFit="contain"
          />
        </div>
        <div className="mt-4">
          <p className="text-sm">Zoom</p>
          <Slider
            value={[zoom]}
            min={1}
            max={3}
            step={0.1}
            onValueChange={(values: number[]) => setZoom(values[0])}
          />
          {note && (
            <div className="mt-2 text-center text-muted-foreground text-xs">
              {note}
            </div>
          )}
        </div>
        <DialogFooter className="mt-4 flex justify-end space-x-2">
          <Button variant="secondary" onClick={onCancel} size="sm">
            {cancelText}
          </Button>
          <Button
            onClick={handleCrop}
            disabled={isProcessing || !croppedAreaPixels}
            size="sm"
          >
            {isProcessing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {processingText}
              </>
            ) : (
              confirmText
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ImageCropper;
