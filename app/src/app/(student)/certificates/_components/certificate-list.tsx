'use client';

import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useUserCertificates } from '@/hooks/certificate';
import { format } from 'date-fns';
import { FileText } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

interface CertificateListProps {
  fallback: ReactNode;
}

/**
 * A simplified certificate list component that displays certificates as cards
 */
export function CertificateList({ fallback }: CertificateListProps) {
  const { data: certificates, isLoading, error } = useUserCertificates();

  if (isLoading) {
    return <CertificateListSkeleton />;
  }

  if (error || !certificates || certificates.length === 0) {
    return fallback;
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {certificates.map((certificate) => (
        <Link
          href={`/certificates/${certificate.id}`}
          key={certificate.id}
          className="group block transition-transform hover:scale-[1.02] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <Card className="h-full border transition-colors hover:border-primary/50 hover:shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10">
                  <FileText className="h-5 w-5 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="line-clamp-2 font-medium text-sm leading-tight">
                    {certificate.courseTitle}
                  </h3>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-0">
              <div className="space-y-2 text-muted-foreground text-xs">
                <div className="flex items-center justify-between">
                  <span>Issued to:</span>
                  <span className="font-medium text-foreground">
                    {certificate.recipientName}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Date:</span>
                  <span className="font-medium text-foreground">
                    {certificate.issuedAt
                      ? format(new Date(certificate.issuedAt), 'MMM d, yyyy')
                      : 'Pending'}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}

function CertificateListSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <Card key={index} className="h-full">
          <CardHeader className="pb-3">
            <div className="flex items-start gap-3">
              <Skeleton className="h-10 w-10 rounded-lg" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-0">
            <div className="space-y-2">
              <div className="flex justify-between">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-3 w-20" />
              </div>
              <div className="flex justify-between">
                <Skeleton className="h-3 w-12" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
