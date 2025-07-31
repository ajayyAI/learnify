'use client';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useCertificateById,
  useCertificateDownload,
} from '@/hooks/certificate';
import { format } from 'date-fns';
import { Calendar, Download, Loader2, Lock, User } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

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

  const { downloadCertificate, isDownloading } = useCertificateDownload();

  const handleDownload = () => {
    if (!certificate) return;

    downloadCertificate({
      certificateId: certificate.id,
      courseTitle: certificate.courseTitle,
    });
  };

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
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-semibold text-2xl">{certificate.courseTitle}</h1>
          <p className="mt-1 text-muted-foreground text-sm">
            Certificate of Completion
          </p>
        </div>

        <Button
          onClick={handleDownload}
          disabled={isDownloading}
          className="gap-2 sm:w-auto"
        >
          {isDownloading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          {isDownloading ? 'Downloading...' : 'Download'}
        </Button>
      </div>

      {/* Certificate Info */}
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-3 rounded-lg border bg-card p-3">
          <User className="h-4 w-4 text-muted-foreground" />
          <div>
            <p className="text-muted-foreground text-xs">Recipient</p>
            <p className="font-medium text-sm">{certificate.recipientName}</p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-lg border bg-card p-3">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <div>
            <p className="text-muted-foreground text-xs">Issued</p>
            <p className="font-medium text-sm">
              {certificate.issuedAt
                ? format(new Date(certificate.issuedAt), 'MMM d, yyyy')
                : 'Pending'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-lg border bg-card p-3">
          <Lock className="h-4 w-4 text-muted-foreground" />
          <div>
            <p className="text-muted-foreground text-xs">ID</p>
            <code className="font-mono text-xs">
              {certificate.serialNumber.slice(-8)}
            </code>
          </div>
        </div>
      </div>

      {/* PDF Preview */}
      <div className="rounded-lg border bg-card p-1">
        {certificate.pdfUrl ? (
          <PdfViewer
            fileUrl={certificate.pdfUrl}
            className="w-full rounded"
            onLoad={() => console.log('PDF loaded')}
            onError={(error) => console.error('PDF error:', error)}
          />
        ) : (
          <div className="flex h-96 items-center justify-center rounded bg-muted">
            <p className="text-muted-foreground text-sm">
              Certificate is being generated...
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export function CertificateDetailSkeleton() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Skeleton className="h-8 w-64" />
          <Skeleton className="mt-1 h-4 w-40" />
        </div>
        <Skeleton className="h-10 w-28" />
      </div>

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div
            key={idx}
            className="flex items-center gap-3 rounded-lg border bg-card p-3"
          >
            <Skeleton className="h-4 w-4" />
            <div className="flex-1">
              <Skeleton className="mb-1 h-3 w-16" />
              <Skeleton className="h-4 w-20" />
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-lg border bg-card p-1">
        <Skeleton className="h-96 w-full rounded" />
      </div>
    </div>
  );
}
