import { toast } from '@/components/ui/sonner';
import { CERTIFICATE_KEYS } from '@/constants/queries';
import {
  getCertificateById,
  getUserCertificates,
} from '@/services/certificate-service';
import { getCertificateDownloadUrl } from '@/services/certificate-service';
import { createSafeFilename, downloadFile } from '@/utils/download';
import { useQuery } from '@tanstack/react-query';
import { useMutation } from '@tanstack/react-query';

export interface Certificate {
  id: string;
  userId: string;
  enrollmentId: string;
  courseId: string;
  serialNumber: string;
  publicViewId: string;
  publicViewUrl: string;
  status: 'ISSUED' | 'REVOKED';
  issuedAt: string;
  expiresAt?: string;
  recipientName: string;
  courseTitle: string;
  revocationReason?: string;
  pdfUrl?: string;
  publicPdfUrl?: string;
  completionDate: string;
  issuerName: string;
}

/**
 * Hook for fetching all certificates for the current user
 * @param options - Optional configuration options
 * @returns Query result with user's certificates
 */
export const useUserCertificates = (options?: {
  enabled?: boolean;
  headers?: Record<string, string>;
}) => {
  const { enabled = true, headers } = options || {};

  return useQuery<Certificate[], Error>({
    queryKey: CERTIFICATE_KEYS.lists(),
    queryFn: async () => {
      const response = await getUserCertificates({ headers });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to fetch certificates');
      }
      return response.data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    enabled,
  });
};

/**
 * Hook for fetching a certificate by ID
 * @param id - Certificate ID
 * @param options - Optional configuration options
 * @returns Query result with certificate data
 */
export const useCertificateById = (
  id: string,
  options?: {
    enabled?: boolean;
    headers?: Record<string, string>;
  }
) => {
  const { enabled = true, headers } = options || {};

  return useQuery<Certificate, Error>({
    queryKey: CERTIFICATE_KEYS.detail(id),
    queryFn: async () => {
      const response = await getCertificateById(id, { headers });
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to fetch certificate');
      }
      return response.data;
    },
    enabled: !!id && enabled,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

interface UseCertificateDownloadOptions {
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}

/**
 * Hook for downloading certificates with proper error handling and loading states
 */
export function useCertificateDownload(
  options?: UseCertificateDownloadOptions
) {
  const mutation = useMutation({
    mutationFn: async ({
      certificateId,
      courseTitle,
    }: {
      certificateId: string;
      courseTitle: string;
    }) => {
      // Get download URL from API
      const response = await getCertificateDownloadUrl(certificateId);

      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to get download URL');
      }

      // Create safe filename and download
      const filename = createSafeFilename(courseTitle, 'pdf');
      downloadFile(response.data.url, filename);

      return { filename };
    },
    onSuccess: (data) => {
      toast.success(`Certificate downloaded as ${data.filename}`);
      options?.onSuccess?.();
    },
    onError: (error) => {
      const errorMessage =
        error instanceof Error ? error.message : 'Download failed';
      toast.error(errorMessage);
      options?.onError?.(
        error instanceof Error ? error : new Error(errorMessage)
      );
    },
  });

  return {
    downloadCertificate: mutation.mutate,
    isDownloading: mutation.isPending,
    error: mutation.error,
  };
}
