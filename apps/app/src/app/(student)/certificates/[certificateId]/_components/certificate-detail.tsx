'use client';

import { useCertificateById } from '@/hooks/certificate';
import {
  getCertificateImageUrl,
  getCertificatePdfUrl,
} from '@/services/certificate-service';
import { Button } from '@learnify/design-system/components/ui/button';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { DownloadIcon, Loader2Icon, ShareIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

interface CertificateDetailProps {
  certificateId: string;
}

/**
 * Component to display a detailed view of a certificate
 * Uses the exact HTML/CSS from the certificate template
 */
export function CertificateDetail({ certificateId }: CertificateDetailProps) {
  const router = useRouter();
  const certificateRef = useRef<HTMLDivElement>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const {
    data: certificate,
    isLoading: isLoadingCertificate,
    error: certificateError,
  } = useCertificateById(certificateId);

  const isLoading = isLoadingCertificate;
  const error = certificateError;

  // State to track when to refresh the image
  const [refreshCounter, setRefreshCounter] = useState(0);

  const [imageUrl, setImageUrl] = useState('');
  const [isImageLoading, setIsImageLoading] = useState(true);

  useEffect(() => {
    if (certificate) {
      setIsImageLoading(true);
      setImageUrl(getCertificateImageUrl(certificate.id, true, true));
    }
  }, [certificate]);

  useEffect(() => {
    if (certificate && refreshCounter > 0) {
      setIsImageLoading(true);
      setImageUrl(getCertificateImageUrl(certificate.id, true, true));
    }
  }, [refreshCounter, certificate]);

  const handleImageLoad = () => {
    setIsImageLoading(false);
  };

  const handleImageError = () => {
    setIsImageLoading(false);
    toast.error('Unable to load certificate image. Please try refreshing.', {
      duration: 5000,
      action: {
        label: 'Refresh',
        onClick: refreshCertificateImage,
      },
    });
  };

  // Function to refresh the certificate image
  const refreshCertificateImage = () => {
    setRefreshCounter((prev) => prev + 1);
    toast.success('Certificate image refreshed');
  };

  // Handle redirect if certificate not found or error occurred
  useEffect(() => {
    if (!isLoading && (error || !certificate)) {
      // Redirect to certificates list if certificate not found
      router.push('/certificates');
    }
  }, [error, certificate, isLoading, router]);

  if (isLoading) {
    return <CertificateDetailSkeleton />;
  }

  if (error || !certificate) {
    return <CertificateDetailSkeleton />;
  }

  const handleDownload = () => {
    setIsDownloading(true);

    // Create a link element to trigger the download
    const link = document.createElement('a');
    link.href = getCertificatePdfUrl(certificate.id);
    link.setAttribute(
      'download',
      `${certificate.courseTitle.replace(/\s+/g, '_')}_Certificate.pdf`
    );
    link.setAttribute('target', '_blank');
    document.body.appendChild(link);

    // Start download
    link.click();

    // Clean up the link element
    document.body.removeChild(link);

    // Reset loading state
    setIsDownloading(false);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-bold text-3xl">Certificate</h1>
      </div>
      <div className="mb-6 flex flex-wrap justify-end gap-4">
        <Button
          variant="default"
          className="gap-2"
          onClick={handleDownload}
          disabled={isDownloading}
        >
          {isDownloading ? (
            <>
              <Loader2Icon className="h-4 w-4 animate-spin" />
              Downloading...
            </>
          ) : (
            <>
              <DownloadIcon className="h-4 w-4" />
              Download PDF
            </>
          )}
        </Button>

        <Button
          variant="outline"
          className="gap-2"
          onClick={() => {
            if (navigator.share) {
              navigator
                .share({
                  title: `${certificate.courseTitle} Certificate`,
                  text: `Check out my certificate for completing ${certificate.courseTitle}`,
                  url: certificate.publicViewUrl,
                })
                .catch(() => {
                  navigator.clipboard.writeText(certificate.publicViewUrl);
                  toast.success('Certificate link copied to clipboard');
                });
            } else {
              navigator.clipboard.writeText(certificate.publicViewUrl);
              toast.success('Certificate link copied to clipboard');
            }
          }}
        >
          <ShareIcon className="h-4 w-4" />
          Share Certificate
        </Button>
      </div>

      {/* Certificate Preview */}
      <div className="mb-6 overflow-hidden rounded-lg shadow-lg">
        <div className="p-4">
          {certificate ? (
            <div className="certificate-preview-container mx-auto">
              <div
                className="certificate-frame relative mx-auto overflow-hidden rounded-md border border-border bg-card shadow-md"
                style={{
                  maxWidth: '100%',
                  height: 'auto',
                  aspectRatio: '1.414/1',
                }}
              >
                <div
                  ref={certificateRef}
                  className="certificate-content flex h-full w-full items-center justify-center"
                >
                  <div className="flex h-full w-full items-center justify-center">
                    {isImageLoading && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Loader2Icon className="h-8 w-8 animate-spin text-primary/50" />
                      </div>
                    )}
                    {/* biome-ignore lint/nursery/noImgElement: Using img element for CORS compatibility */}
                    <img
                      key={`certificate-image-${refreshCounter}`}
                      src={
                        imageUrl ||
                        getCertificateImageUrl(certificate.id, true, false)
                      }
                      alt={`Certificate for ${certificate.courseTitle}`}
                      className="max-h-full max-w-full object-contain"
                      style={{ display: isImageLoading ? 'none' : 'block' }}
                      crossOrigin="use-credentials"
                      onLoad={handleImageLoad}
                      onError={handleImageError}
                    />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              <Loader2Icon className="h-8 w-8 animate-spin text-primary/50" />
              <span className="ml-2 text-muted-foreground">
                Loading certificate...
              </span>
            </>
          )}
        </div>
      </div>

      <div className="text-center text-muted-foreground text-sm">
        <p>
          This certificate can be verified at{' '}
          <a
            href={`/verify-certificate?id=${certificate.publicViewId}`}
            className="text-primary hover:underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            learnify.io/verify-certificate
          </a>
        </p>
      </div>
    </div>
  );
}

export function CertificateDetailSkeleton() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center justify-between">
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-6 w-20" />
      </div>

      <div className="mb-6 flex flex-wrap justify-end gap-4">
        <Skeleton className="h-10 w-36" />
        <Skeleton className="h-10 w-36" />
        <Skeleton className="h-10 w-36" />
      </div>

      <div className="mb-6 overflow-hidden rounded-lg bg-white shadow-lg">
        <div className="border-primary/20 border-b bg-primary/10 p-4">
          <Skeleton className="mx-auto h-6 w-48" />
        </div>

        <div className="flex justify-center p-4">
          <Skeleton className="h-[600px] w-full max-w-4xl" />
        </div>
      </div>

      <div className="text-center">
        <Skeleton className="mx-auto h-4 w-72" />
      </div>
    </div>
  );
}
