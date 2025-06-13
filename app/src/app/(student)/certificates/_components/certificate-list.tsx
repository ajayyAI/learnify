'use client';

import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from '@/components/ui/card';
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
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {certificates.map((certificate) => (
        <Link
          href={`/certificates/${certificate.id}`}
          key={certificate.id}
          className="group hover:-translate-y-1 block rounded-lg transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Card className="h-full overflow-hidden border-2 border-border/50 bg-card transition-colors duration-200 hover:border-primary/30 hover:shadow-md">
            <CardHeader className="relative bg-gradient-to-br from-primary/5 to-primary/10 p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <FileText className="h-7 w-7" />
                </div>
                <h3 className="line-clamp-2 font-semibold text-foreground text-lg">
                  {certificate.courseTitle}
                </h3>
              </div>
            </CardHeader>

            <CardContent className="p-6 pt-4">
              <div className="space-y-4">
                <div className="space-y-2">
                  <p className="font-medium text-muted-foreground text-sm">
                    Recipient
                  </p>
                  <p className="font-medium text-foreground">
                    {certificate.recipientName}
                  </p>
                </div>
                <div className="space-y-2">
                  <p className="font-medium text-muted-foreground text-sm">
                    Issued Date
                  </p>
                  <p className="font-medium text-foreground">
                    {certificate.issuedAt
                      ? format(new Date(certificate.issuedAt), 'MMMM d, yyyy')
                      : 'Not issued yet'}
                  </p>
                </div>
              </div>
            </CardContent>

            <CardFooter className="border-border/50 border-t bg-muted/10 p-0">
              <div className="w-full px-6 py-3 text-center font-medium text-primary text-sm transition-colors group-hover:bg-primary/5">
                View Certificate
              </div>
            </CardFooter>
          </Card>
        </Link>
      ))}
    </div>
  );
}

function CertificateListSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 3 }).map((_, index) => (
        <Card
          key={index}
          className="h-full overflow-hidden border-2 border-border/50"
        >
          <CardHeader className="bg-muted/10 p-6">
            <div className="flex items-center gap-4">
              <Skeleton className="h-14 w-14 rounded-xl" />
              <Skeleton className="h-6 w-3/4" />
            </div>
          </CardHeader>

          <CardContent className="space-y-4 p-6 pt-4">
            <div className="space-y-2">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-5 w-full" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-5 w-32" />
            </div>
          </CardContent>

          <div className="border-border/50 border-t bg-muted/10 p-0">
            <Skeleton className="mx-6 my-3 h-5 w-32" />
          </div>
        </Card>
      ))}
    </div>
  );
}
