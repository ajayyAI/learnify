'use client';

import { useCertificateVerification } from '@/hooks/certificate';
import { useDebounce } from '@/hooks/use-debounce';
import { getPublicCertificatePdfUrl } from '@/services/certificate-service';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
} from '@learnify/design-system/components/ui/card';
import { Input } from '@learnify/design-system/components/ui/input';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { format } from 'date-fns';
import {
  CheckCircleIcon,
  DownloadIcon,
  Loader2Icon,
  SearchIcon,
  XCircleIcon,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';

/**
 * Search form for certificate verification
 */
function CertificateSearchForm({
  verificationId,
  setVerificationId,
  isSerial,
  setIsSerial,
  handleVerify,
  isLoading,
}: {
  verificationId: string;
  setVerificationId: (id: string) => void;
  isSerial: boolean;
  setIsSerial: (isSerial: boolean) => void;
  handleVerify: () => void;
  isLoading: boolean;
}) {
  return (
    <Card className="mb-8">
      <CardHeader>
        <div className="flex flex-col gap-4 sm:flex-row">
          <Input
            placeholder="Enter certificate ID or serial number"
            value={verificationId}
            onChange={(e) => setVerificationId(e.target.value)}
            className="flex-1"
          />
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() => setIsSerial(!isSerial)}
            >
              {isSerial ? 'Using Serial Number' : 'Using Certificate ID'}
            </Button>
            <Button
              className="w-full gap-2 sm:w-auto"
              onClick={handleVerify}
              disabled={!verificationId.trim() || isLoading}
            >
              <SearchIcon className="h-4 w-4" />
              Verify
            </Button>
          </div>
        </div>
      </CardHeader>
    </Card>
  );
}

/**
 * Certificate verification result display
 */
function VerificationResult({
  verificationResult,
}: {
  verificationResult: {
    isValid: boolean;
    certificate?: {
      id: string;
      serialNumber: string;
      publicViewId: string;
      recipientName: string;
      courseTitle: string;
      issuerName: string;
      completionDate?: string;
      issuedAt?: string;
      expiresAt?: string;
      status: string;
      pdfUrl?: string;
    };
    errorMessage?: string;
  };
}) {
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = (publicViewId: string, courseTitle?: string) => {
    setIsDownloading(true);

    // Create a link element to trigger the download
    const link = document.createElement('a');
    link.href = getPublicCertificatePdfUrl(publicViewId);
    link.setAttribute(
      'download',
      courseTitle
        ? `${courseTitle.replace(/\s+/g, '_')}_Certificate.pdf`
        : 'certificate.pdf'
    );
    link.setAttribute('target', '_blank');
    document.body.appendChild(link);

    // Start download
    link.click();

    // Clean up the link element
    document.body.removeChild(link);

    // Show success message and reset loading state after a short delay
    // This gives the browser time to start the download
    setTimeout(() => {
      setIsDownloading(false);
      toast.success('Certificate download started');
    }, 800);
  };
  if (!verificationResult) return null;

  return (
    <Card
      className={
        verificationResult.isValid ? 'border-success' : 'border-destructive'
      }
    >
      <CardHeader className="flex-row items-center justify-between border-b pb-4">
        <div className="flex items-center gap-2">
          {verificationResult.isValid ? (
            <>
              <CheckCircleIcon className="h-6 w-6 text-success" />
              <h2 className="font-semibold text-success text-xl">
                Certificate Verified
              </h2>
            </>
          ) : (
            <>
              <XCircleIcon className="h-6 w-6 text-destructive" />
              <h2 className="font-semibold text-destructive text-xl">
                Invalid Certificate
              </h2>
            </>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        {verificationResult.isValid && verificationResult.certificate ? (
          <div>
            <h3 className="mb-4 font-semibold text-lg">
              Certificate Information
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="font-medium text-muted-foreground text-sm">
                  Course
                </p>
                <p className="font-semibold">
                  {verificationResult.certificate.courseTitle}
                </p>
              </div>
              <div>
                <p className="font-medium text-muted-foreground text-sm">
                  Recipient
                </p>
                <p>{verificationResult.certificate.recipientName}</p>
              </div>
              <div>
                <p className="font-medium text-muted-foreground text-sm">
                  Issue Date
                </p>
                <p>
                  {verificationResult.certificate.issuedAt
                    ? format(
                        new Date(verificationResult.certificate.issuedAt),
                        'MMM d, yyyy'
                      )
                    : 'N/A'}
                </p>
              </div>
              <div>
                <p className="font-medium text-muted-foreground text-sm">
                  Completion Date
                </p>
                <p>
                  {verificationResult.certificate.completionDate
                    ? format(
                        new Date(verificationResult.certificate.completionDate),
                        'MMM d, yyyy'
                      )
                    : 'N/A'}
                </p>
              </div>
              <div>
                <p className="font-medium text-muted-foreground text-sm">
                  Serial Number
                </p>
                <p className="font-mono text-sm">
                  {verificationResult.certificate.serialNumber}
                </p>
              </div>
              <div>
                <p className="font-medium text-muted-foreground text-sm">
                  Issuer
                </p>
                <p>{verificationResult.certificate.issuerName}</p>
              </div>
            </div>
          </div>
        ) : null}

        {!verificationResult.isValid && (
          <div className="rounded-md bg-destructive/10 p-4 text-destructive">
            <p className="font-medium">
              Reason: {verificationResult.errorMessage}
            </p>
          </div>
        )}

        {verificationResult.isValid &&
          verificationResult.certificate?.publicViewId && (
            <div className="mt-6 flex justify-center">
              <Button
                variant="outline"
                className="gap-2"
                onClick={() => {
                  if (verificationResult.certificate?.publicViewId) {
                    handleDownload(
                      verificationResult.certificate.publicViewId,
                      verificationResult.certificate.courseTitle
                    );
                  }
                }}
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
                    Download Certificate
                  </>
                )}
              </Button>
            </div>
          )}
      </CardContent>
    </Card>
  );
}

/**
 * Client component that uses searchParams
 */
function CertificateSearchParamsHandler({
  onIdFound,
}: {
  onIdFound: (id: string) => void;
}) {
  const searchParams = useSearchParams();

  // Extract ID from URL query parameters
  useEffect(() => {
    const id = searchParams.get('id');
    if (id) {
      onIdFound(id);
    }
  }, [searchParams, onIdFound]);

  return null; // This component doesn't render anything
}

/**
 * Main verification page component
 */
export default function VerifyCertificatePage() {
  const [verificationId, setVerificationId] = useState<string>('');
  const [isSerial, setIsSerial] = useState<boolean>(false);
  const [isTyping, setIsTyping] = useState<boolean>(false);

  // Debounce the verification ID to prevent unnecessary API calls while typing
  const debouncedVerificationId = useDebounce<string>(verificationId, 500);

  // Handle ID found in search params
  const handleIdFound = (id: string) => {
    setVerificationId(id);
    setIsSerial(false);
  };

  // Handle input change with typing indicator
  const handleInputChange = (value: string) => {
    setIsTyping(true);
    setVerificationId(value);
  };

  // Prepare verification parameters based on ID type and use debounced value
  const verificationParams = isSerial
    ? { serialNumber: debouncedVerificationId || undefined }
    : { publicViewId: debouncedVerificationId || undefined };

  // Only enable the query when we have a verification ID
  const _enabled = !!debouncedVerificationId; // Prefixed with underscore to indicate intentional unused variable

  const {
    data: verificationResult,
    isLoading,
    error,
    refetch,
  } = useCertificateVerification(verificationParams);

  // Handle error display
  useEffect(() => {
    if (error) {
      toast.error(
        error instanceof Error ? error.message : 'Verification failed'
      );
    }
  }, [error]);

  // Reset typing indicator when debounced value changes
  useEffect(() => {
    if (isTyping && debouncedVerificationId === verificationId) {
      setIsTyping(false);
    }
  }, [debouncedVerificationId, verificationId, isTyping]);

  const handleVerify = () => {
    if (!verificationId.trim()) {
      toast.error('Please enter a certificate ID or serial number');
      return;
    }
    refetch();
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Wrap the component that uses useSearchParams in Suspense */}
      <Suspense>
        <CertificateSearchParamsHandler onIdFound={handleIdFound} />
      </Suspense>

      <div className="mb-8 text-center">
        <h1 className="mb-2 font-bold text-3xl">Verify Certificate</h1>
        <p className="text-muted-foreground">
          Verify the authenticity of a Learnify certificate using the
          certificate ID or serial number
        </p>
      </div>

      <CertificateSearchForm
        verificationId={verificationId}
        setVerificationId={handleInputChange}
        isSerial={isSerial}
        setIsSerial={setIsSerial}
        handleVerify={handleVerify}
        isLoading={isLoading || isTyping}
      />

      {(isLoading || isTyping) && <VerificationSkeleton />}

      {!isLoading && !isTyping && verificationResult && (
        <VerificationResult verificationResult={verificationResult} />
      )}
    </div>
  );
}

function VerificationSkeleton() {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between border-b pb-4">
        <Skeleton className="h-8 w-48" />
      </CardHeader>
      <CardContent className="pt-4">
        <Skeleton className="mb-4 h-6 w-48" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index}>
              <Skeleton className="mb-1 h-4 w-32" />
              <Skeleton className="h-5 w-48" />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
