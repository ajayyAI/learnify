'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@learnify/design-system/components/ui/dialog';
import { Slider } from '@learnify/design-system/components/ui/slider';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { Loader2 } from 'lucide-react';
import { type FC, useCallback, useState } from 'react';
import Cropper, { type Area } from 'react-easy-crop';

interface ThumbnailCropperProps {
  src: string;
  originalFile: File;
  aspect: number;
  onCancel: () => void;
  onComplete: (file: File) => void;
}

const THUMBNAIL_WIDTH = 1280;
const THUMBNAIL_HEIGHT = 720;

async function createImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', (error) => reject(error));
    image.setAttribute('crossOrigin', 'anonymous');
    image.src = url;
  });
}

async function getCroppedImg(imageSrc: string, pixelCrop: Area): Promise<Blob> {
  try {
    const image = await createImage(imageSrc);

    const cropCanvas = document.createElement('canvas');
    cropCanvas.width = pixelCrop.width;
    cropCanvas.height = pixelCrop.height;
    const cropCtx = cropCanvas.getContext('2d');

    if (!cropCtx) throw new Error('Canvas context not available');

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

    const resizeCanvas = document.createElement('canvas');
    resizeCanvas.width = THUMBNAIL_WIDTH;
    resizeCanvas.height = THUMBNAIL_HEIGHT;
    const resizeCtx = resizeCanvas.getContext('2d');

    if (!resizeCtx) throw new Error('Resize canvas context not available');

    resizeCtx.imageSmoothingEnabled = true;
    resizeCtx.imageSmoothingQuality = 'high';
    resizeCtx.drawImage(
      cropCanvas,
      0,
      0,
      cropCanvas.width,
      cropCanvas.height,
      0,
      0,
      THUMBNAIL_WIDTH,
      THUMBNAIL_HEIGHT
    );

    // Convert to WebP for better compression with good quality
    return new Promise<Blob>((resolve, reject) => {
      try {
        resizeCanvas.toBlob(
          (blob) => {
            if (blob) {
              // Check if the optimized image is larger than 1MB
              if (blob.size > 1024 * 1024) {
                // If it's too large, try with lower quality
                resizeCanvas.toBlob(
                  (smallerBlob) => {
                    if (smallerBlob) resolve(smallerBlob);
                    else reject(new Error('Failed to optimize image'));
                  },
                  'image/webp',
                  0.75
                );
              } else {
                resolve(blob);
              }
            } else {
              reject(new Error('Canvas is empty'));
            }
          },
          'image/webp',
          0.85
        );
      } catch (_error) {
        reject(new Error('Failed to create blob from canvas'));
      }
    });
  } catch (error) {
    throw new Error(
      `Error cropping image: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

export const ThumbnailCropper: FC<ThumbnailCropperProps> = ({
  src,
  originalFile,
  aspect,
  onCancel,
  onComplete,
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

      const blob = await getCroppedImg(src, croppedAreaPixels);

      const fileNameBase =
        originalFile.name.substring(0, originalFile.name.lastIndexOf('.')) ||
        originalFile.name;
      const newFileName = `${fileNameBase}.webp`;

      const file = new File([blob], newFileName, {
        type: 'image/webp',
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
          <DialogTitle>Crop Thumbnail</DialogTitle>
          <DialogDescription>
            Crop your thumbnail to the desired size.
          </DialogDescription>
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
        </div>
        <DialogFooter className="mt-4 flex justify-end space-x-2">
          <Button variant="secondary" onClick={onCancel} size="sm">
            Cancel
          </Button>
          <Button
            onClick={handleCrop}
            disabled={isProcessing || !croppedAreaPixels}
            size="sm"
          >
            {isProcessing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Processing...
              </>
            ) : (
              'Crop & Upload'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
