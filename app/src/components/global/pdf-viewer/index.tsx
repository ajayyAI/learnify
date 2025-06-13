'use client';

import { Loader2 } from 'lucide-react';
import { type FC, useEffect, useState } from 'react';

export interface PdfViewerProps {
  fileUrl: string;
  className?: string;
  onLoad?: () => void;
  onError?: (error: Error) => void;
}

export const PdfViewer: FC<PdfViewerProps> = ({
  fileUrl,
  className = '',
  onLoad,
  onError,
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Construct the PDF URL with viewer parameters for landscape view
  const pdfUrl = `${fileUrl}#toolbar=0&navpanes=0&view=FitH&zoom=FitH&scrollbar=0`;

  useEffect(() => {
    setIsLoading(true);
    setError(null);
  }, []);

  const handleLoad = () => {
    setIsLoading(false);
    onLoad?.();
  };

  const handleError = () => {
    const error = new Error('Failed to load PDF');
    setError(error);
    onError?.(error);
    setIsLoading(false);
  };

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-red-200 border-dashed bg-gray-50 p-8">
        <p className="mb-2 font-medium text-red-600">Failed to load PDF</p>
        <p className="text-center text-gray-500 text-sm">
          The certificate could not be displayed. Please try again later.
        </p>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full ${className}`}
      style={{ aspectRatio: '1.414 / 1' }}
    >
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-50">
          <div className="flex flex-col items-center">
            <Loader2 className="mb-2 h-8 w-8 animate-spin text-primary" />
            <p className="text-muted-foreground text-sm">
              Loading certificate...
            </p>
          </div>
        </div>
      )}
      <div className={`h-full w-full ${isLoading ? 'invisible' : 'visible'}`}>
        <iframe
          src={pdfUrl}
          className="m-0 block h-full w-full border-0 p-0"
          title="Certificate PDF"
          loading="eager"
          onLoad={handleLoad}
          onError={handleError}
          style={{
            width: '100%',
            height: '100%',
            backgroundColor: 'transparent',
            display: 'block',
            border: 'none',
          }}
        />
      </div>
    </div>
  );
};

export default PdfViewer;
