import { CERTIFICATE_KEYS } from '@/constants/queries';
import {
  getCertificateById,
  getUserCertificates,
} from '@/services/certificate-service';
import { useQuery } from '@tanstack/react-query';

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
