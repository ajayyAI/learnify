import { apiClient } from '@/lib/api/api-client';
import type { ApiClientResponse } from '@/lib/api/types';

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

// Type alias for immutability
type ReadonlyCertificate = Readonly<Certificate>;

const CERTIFICATE_BASE_PATH = '/api/v1/certificates';

/**
 * Get all certificates for the authenticated user
 * @param requestOptions - Optional request options including headers with cookie
 * @returns List of user's certificates
 */
export const getUserCertificates = async (requestOptions?: {
  headers?: Record<string, string>;
}): Promise<ApiClientResponse<ReadonlyCertificate[]>> => {
  try {
    return await apiClient<ReadonlyCertificate[]>(
      `${CERTIFICATE_BASE_PATH}/user/certificates`,
      {
        cache: 'no-store', // Always fetch fresh data for user-specific content
        headers: requestOptions?.headers,
      }
    );
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error ? error.message : 'Failed to fetch certificates',
      status: 500,
      success: false,
    };
  }
};

/**
 * Get certificate by ID
 * @param id - Certificate ID
 * @param requestOptions - Optional request options including headers with cookie
 * @returns Certificate data
 */
export const getCertificateById = async (
  id: string,
  requestOptions?: { headers?: Record<string, string> }
): Promise<ApiClientResponse<ReadonlyCertificate>> => {
  try {
    return await apiClient<ReadonlyCertificate>(
      `${CERTIFICATE_BASE_PATH}/${id}`,
      {
        cache: 'no-store',
        headers: requestOptions?.headers,
      }
    );
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error ? error.message : 'Failed to fetch certificate',
      status: 500,
      success: false,
    };
  }
};

/**
 * Get certificate by publicViewId (public, no auth)
 * @param publicViewId - Public view ID
 */
export const getCertificateByPublicViewId = async (
  publicViewId: string
): Promise<ApiClientResponse<ReadonlyCertificate>> => {
  try {
    return await apiClient<ReadonlyCertificate>(
      `${CERTIFICATE_BASE_PATH}/public/${publicViewId}`,
      {
        cache: 'no-store',
      }
    );
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error ? error.message : 'Failed to fetch certificate',
      status: 500,
      success: false,
    };
  }
};
