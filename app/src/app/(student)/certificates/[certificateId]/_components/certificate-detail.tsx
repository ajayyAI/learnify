'use client';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useCertificateById } from '@/hooks/certificate';
import { createSafeFilename, downloadFile } from '@/utils/download';
import { format } from 'date-fns';
import { Calendar, Download, Loader2, Lock, User } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

// Lazy load PDF viewer to avoid increasing initial bundle size and to keep SSR safe
const PdfViewer = dynamic(
  () => import('@/components/global/pdf-viewer').then((m) => m.PdfViewer),
  {
    ssr: false,
  }
);

interface CertificateDetailProps {
  certificateId: string;
}

/**
 * Component to display a detailed view of a certificate
 * Uses the exact HTML/CSS from the certificate template
 */
export function CertificateDetail({ certificateId }: CertificateDetailProps) {
  const router = useRouter();
  const {
    data: certificate,
    isLoading,
    error,
  } = useCertificateById(certificateId);

  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = useCallback(async () => {
    if (!certificate?.pdfUrl) return;

    setIsDownloading(true);
    try {
      const filename = createSafeFilename(certificate.courseTitle, 'pdf');
      await downloadFile(certificate.pdfUrl, filename);
    } catch (_err) {
      // Error is handled by the UI state (isDownloading will be set to false)
    } finally {
      setIsDownloading(false);
    }
  }, [certificate]);

  useEffect(() => {
    if (!isLoading && (error || !certificate)) {
      // Redirect to certificates list if certificate not found
      router.push('/certificates');
    }
  }, [error, certificate, isLoading, router]);

  if (isLoading || error || !certificate) {
    return <CertificateDetailSkeleton />;
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-bold text-3xl">Certificate</h1>
          <p className="mt-1 text-muted-foreground">
            {certificate.courseTitle}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button
            variant="default"
            className="min-w-[120px] gap-2"
            onClick={handleDownload}
            disabled={isDownloading || !certificate?.pdfUrl}
          >
            {isDownloading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {isDownloading ? 'Downloading...' : 'Download PDF'}
          </Button>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="flex items-center gap-3 rounded-lg border bg-card p-3">
          <div className="rounded-full bg-primary/10 p-2">
            <User className="h-4 w-4 text-primary" />
          </div>
          <div>
            <p className="text-muted-foreground text-xs">Issued to</p>
            <p className="font-medium">{certificate.recipientName}</p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-lg border bg-card p-3">
          <div className="rounded-full bg-primary/10 p-2">
            <Calendar className="h-4 w-4 text-primary" />
          </div>
          <div>
            <p className="text-muted-foreground text-xs">Issue date</p>
            <p className="font-medium">
              {certificate.issuedAt
                ? format(new Date(certificate.issuedAt), 'MMM d, yyyy')
                : 'N/A'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-lg border bg-card p-3">
          <div className="rounded-full bg-primary/10 p-2">
            <Lock className="h-4 w-4 text-primary" />
          </div>
          <div>
            <p className="text-muted-foreground text-xs">Serial number</p>
            <code className="rounded bg-primary/5 px-2 py-0.5 font-mono text-primary text-xs">
              {certificate.serialNumber}
            </code>
          </div>
        </div>
      </div>

      {/* Certificate PDF Preview */}
      <div className="w-full overflow-hidden">
        <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
          {certificate ? (
            <div className="w-full overflow-hidden shadow-sm">
              <PdfViewer
                fileUrl={certificate.pdfUrl ?? ''}
                className="w-full"
                onLoad={() => console.log('PDF loaded successfully')}
                onError={(error) => console.error('Failed to load PDF:', error)}
              />
            </div>
          ) : (
            <div className="w-full" style={{ aspectRatio: '1.414 / 1' }}>
              <Skeleton className="h-full w-full" />
            </div>
          )}
        </div>
      </div>

      {/* <div className="text-center text-muted-foreground text-sm">
        <p>
          This certificate can be verified at{' '}
          <a
            href={`/verify/${certificate.publicViewId}`}
            className="text-primary hover:underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            learnify.io/verify
          </a>
        </p>
      </div> */}
    </div>
  );
}

export function CertificateDetailSkeleton() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Skeleton className="mb-2 h-10 w-40" />
          <Skeleton className="h-5 w-60" />
        </div>

        <div className="flex flex-wrap gap-3">
          <Skeleton className="h-10 w-36" />
          <Skeleton className="h-10 w-36" />
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div
            key={idx}
            className="flex items-center gap-3 rounded-lg border bg-card p-3"
          >
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="flex-1">
              <Skeleton className="mb-1 h-3 w-1/4" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          </div>
        ))}
      </div>

      <div className="mb-6 overflow-hidden rounded-lg border border-gray-200">
        <Skeleton className="w-full" style={{ aspectRatio: '1.414 / 1' }} />
      </div>

      <div className="text-center">
        <Skeleton className="mx-auto h-4 w-72" />
      </div>
    </div>
  );
}
