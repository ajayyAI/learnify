'use client';

import { useUserCertificates } from '@/hooks/certificate';
import { getCertificatePdfUrl } from '@/services/certificate-service';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from '@learnify/design-system/components/ui/card';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { format } from 'date-fns';
import { DownloadIcon, EyeIcon, Loader2Icon, ShareIcon } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { CertificateStatusBadge } from './certificate-status-badge';

interface CertificateListProps {
  fallback: ReactNode;
}

export function CertificateList({ fallback }: CertificateListProps) {
  const { data: certificates, isLoading, error } = useUserCertificates();
  const [downloadingCertificateId, setDownloadingCertificateId] = useState<
    string | null
  >(null);

  if (isLoading) {
    return <CertificateListSkeleton />;
  }

  if (error || !certificates || certificates.length === 0) {
    return fallback;
  }

  const handleDownload = (certificateId: string) => {
    setDownloadingCertificateId(certificateId);

    // Create a link element to trigger the download
    const link = document.createElement('a');
    link.href = getCertificatePdfUrl(certificateId);
    link.setAttribute('download', 'certificate.pdf');
    link.setAttribute('target', '_blank');
    document.body.appendChild(link);

    // Start download
    link.click();

    // Clean up the link element
    document.body.removeChild(link);

    // Show success message and reset loading state after a short delay
    // This gives the browser time to start the download
    setTimeout(() => {
      setDownloadingCertificateId(null);
      toast.success('Certificate download started');
    }, 800);
  };

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {certificates.map((certificate) => (
        <Card
          key={certificate.id}
          className="group relative overflow-hidden transition-all duration-300 hover:shadow-lg hover:ring-1 hover:ring-primary/20"
        >
          <CardHeader className="relative bg-gradient-to-br from-primary/10 to-primary/5 pb-3">
            <div className="flex items-center justify-between">
              <h3 className="line-clamp-1 font-semibold text-lg tracking-tight">
                {certificate.courseTitle}
              </h3>
              <CertificateStatusBadge
                status={certificate.status}
                className="transition-transform group-hover:scale-105"
              />
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-lg bg-muted/30 p-2 transition-colors group-hover:bg-muted/50">
                <span className="text-muted-foreground text-sm">Issued to</span>
                <span className="font-medium text-sm">
                  {certificate.recipientName}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-muted/30 p-2 transition-colors group-hover:bg-muted/50">
                <span className="text-muted-foreground text-sm">
                  Issue date
                </span>
                <span className="font-medium text-sm">
                  {certificate.issuedAt
                    ? format(new Date(certificate.issuedAt), 'MMM d, yyyy')
                    : 'N/A'}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-muted/30 p-2 transition-colors group-hover:bg-muted/50">
                <span className="text-muted-foreground text-sm">
                  Serial number
                </span>
                <code className="rounded bg-primary/5 px-2 py-0.5 font-mono text-primary text-xs transition-colors group-hover:bg-primary/10">
                  {certificate.serialNumber.substring(0, 8)}...
                </code>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex justify-between gap-2 border-t bg-card p-2">
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="flex-1 transition-colors hover:bg-primary/10 hover:text-primary"
            >
              <Link href={`/certificates/${certificate.id}`}>
                <EyeIcon className="mr-1.5 h-4 w-4" />
                View
              </Link>
            </Button>
            {certificate.pdfUrl && (
              <Button
                variant="ghost"
                size="sm"
                className="flex-1 transition-colors hover:bg-primary/10 hover:text-primary"
                onClick={() => handleDownload(certificate.id)}
                disabled={downloadingCertificateId === certificate.id}
              >
                {downloadingCertificateId === certificate.id ? (
                  <>
                    <Loader2Icon className="mr-1.5 h-4 w-4 animate-spin" />
                    Downloading...
                  </>
                ) : (
                  <>
                    <DownloadIcon className="mr-1.5 h-4 w-4" />
                    Download
                  </>
                )}
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="flex-1 transition-colors hover:bg-primary/10 hover:text-primary"
              onClick={() => {
                if (navigator.share) {
                  navigator
                    .share({
                      title: `${certificate.courseTitle} Certificate`,
                      text: `Check out my certificate for completing ${certificate.courseTitle}`,
                      url: certificate.publicViewUrl,
                    })
                    .catch((error) => console.error('Error sharing:', error));
                } else {
                  navigator.clipboard.writeText(certificate.publicViewUrl);
                  toast.success('Certificate URL copied to clipboard');
                }
              }}
            >
              <ShareIcon className="mr-1.5 h-4 w-4" />
              Share
            </Button>
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}

function CertificateListSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 3 }).map((_, index) => (
        <Card key={index} className="overflow-hidden">
          <CardHeader className="bg-primary/5 pb-2">
            <div className="flex items-center justify-between">
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-5 w-16" />
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="mb-4 space-y-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="flex justify-between">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-4 w-1/3" />
                </div>
              ))}
            </div>
          </CardContent>
          <CardFooter className="flex justify-between gap-2 border-t bg-muted/20 p-2">
            <Skeleton className="h-8 w-full" />
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}
