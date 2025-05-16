import { CERTIFICATE_KEYS } from '@/constants/queries';
import {
  getCertificateById,
  getCertificateByPublicViewId,
  getUserCertificates,
  verifyCertificate,
} from '@/services/certificate-service';
import { type QueryKey, useQuery } from '@tanstack/react-query';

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

interface CertificateVerificationResult {
  isValid: boolean;
  certificate?: Certificate;
  errorMessage?: string;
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

/**
 * Hook for fetching a certificate by public view ID
 * @param publicViewId - Public view ID for certificate
 * @returns Query result with certificate data
 */
export const useCertificateByPublicViewId = (publicViewId: string) => {
  return useQuery<Certificate, Error>({
    queryKey: CERTIFICATE_KEYS.publicView(publicViewId),
    queryFn: async () => {
      const response = await getCertificateByPublicViewId(publicViewId);
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to fetch certificate');
      }
      return response.data;
    },
    enabled: !!publicViewId,
    staleTime: 60 * 60 * 1000, // 1 hour for public certificates
  });
};

/**
 * Hook for verifying a certificate
 * @param params - Verification parameters (serialNumber or publicViewId)
 * @returns Query result with verification data
 */
export const useCertificateVerification = (params: {
  serialNumber?: string;
  publicViewId?: string;
}) => {
  // Create appropriate query key based on available parameters
  const queryKey: QueryKey = params.serialNumber
    ? CERTIFICATE_KEYS.verify.bySerial(params.serialNumber)
    : params.publicViewId
      ? CERTIFICATE_KEYS.verify.byPublicId(params.publicViewId)
      : ['certificate-verify-invalid'];

  // Only enable the query when we have a verification ID
  const shouldEnable = !!(params.serialNumber || params.publicViewId);

  return useQuery<CertificateVerificationResult, Error>({
    queryKey,
    queryFn: async () => {
      const response = await verifyCertificate(params);
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to verify certificate');
      }
      return response.data;
    },
    enabled: shouldEnable,
    staleTime: 60 * 60 * 1000, // 1 hour
    // Error handling moved to onError callback in component
  });
};

// HTML hook removed - we now use direct image rendering instead
