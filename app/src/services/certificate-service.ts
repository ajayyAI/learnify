import { apiClient } from '@/lib/api/api-client';
import type { ApiClientResponse } from '@/lib/api/types';
import { unstable_cache } from 'next/cache';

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
import { keys } from 'env';

const env = keys();
// Type alias for immutability
type ReadonlyCertificate = Readonly<Certificate>;

const CERTIFICATE_BASE_PATH = '/api/v1/certificates';
const NEXT_PUBLIC_BACKEND_URL = env.NEXT_PUBLIC_BACKEND_URL;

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
 * Get certificate by public view ID (for public sharing)
 * @param publicViewId - Public view ID
 * @returns Certificate data
 */
export const getCertificateByPublicViewId = async (
  publicViewId: string
): Promise<ApiClientResponse<ReadonlyCertificate>> => {
  // Use cache for public certificates to improve performance
  const cacheKey = `certificate-public-${publicViewId}`;

  return await unstable_cache(
    async () => {
      try {
        return await apiClient<ReadonlyCertificate>(
          `${CERTIFICATE_BASE_PATH}/public/${publicViewId}`,
          {
            cache: 'force-cache',
          }
        );
      } catch (error) {
        return {
          data: null,
          error:
            error instanceof Error
              ? error.message
              : 'Failed to fetch certificate',
          status: 500,
          success: false,
        };
      }
    },
    [cacheKey],
    {
      revalidate: 3600, // Cache for 1 hour
      tags: [`certificate-${publicViewId}`],
    }
  )();
};

/**
 * Verify a certificate using its serial number or public view ID
 * @param params - Verification parameters (serialNumber or publicViewId)
 * @returns Verification result
 */
export const verifyCertificate = async (params: {
  serialNumber?: string;
  publicViewId?: string;
}): Promise<
  ApiClientResponse<{
    isValid: boolean;
    certificate?: ReadonlyCertificate;
    errorMessage?: string;
  }>
> => {
  try {
    return await apiClient<{
      isValid: boolean;
      certificate?: ReadonlyCertificate;
      errorMessage?: string;
    }>(`${CERTIFICATE_BASE_PATH}/verify`, {
      method: 'POST',
      body: params,
      cache: 'no-store',
    });
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error ? error.message : 'Failed to verify certificate',
      status: 500,
      success: false,
    };
  }
};

/**
 * Get certificate PDF URL
 * @param certificateId - ID of the certificate
 * @returns URL to download the PDF
 */
export const getCertificatePdfUrl = (certificateId: string): string => {
  return `${NEXT_PUBLIC_BACKEND_URL}${CERTIFICATE_BASE_PATH}/${certificateId}/pdf`;
};

/**
 * Get certificate image URL
 * @param certificateId - ID of the certificate
 * @param includeCredentials - Whether to include a timestamp parameter for credentials (default: true)
 * @param isClientSide - Whether this is being called on the client side (default: false)
 * @returns URL to view the certificate as an image
 */
export const getCertificateImageUrl = (
  certificateId: string,
  includeCredentials = true,
  isClientSide = false
): string => {
  const baseUrl = `${NEXT_PUBLIC_BACKEND_URL}${CERTIFICATE_BASE_PATH}/${certificateId}/image`;

  if (includeCredentials) {
    return isClientSide ? `${baseUrl}?t=${Date.now()}` : `${baseUrl}?t=1`;
  }
  return baseUrl;
};

/**
 * Get public PDF URL for a certificate
 * @param publicViewId - Public view ID
 * @returns URL to download the certificate PDF
 */
export const getPublicCertificatePdfUrl = (publicViewId: string): string => {
  return `${NEXT_PUBLIC_BACKEND_URL}${CERTIFICATE_BASE_PATH}/public/${publicViewId}/pdf`;
};
