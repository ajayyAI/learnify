import { CertificateStatus } from "@prisma/client";

export interface CertificateData {
  id: string;
  userId: string;
  enrollmentId: string;
  courseId: string;
  serialNumber: string;
  publicViewId: string;
  status: CertificateStatus;
  issuedAt: Date | string;
  expiresAt?: Date | string;
  recipientName: string;
  courseTitle: string;
  completionDate: Date | string;
  issuerName: string;
  revocationReason?: string;
  pdfUrl?: string;
  publicViewUrl?: string;
}

export interface CertificateVerificationResult {
  isValid: boolean;
  certificate?: CertificateData;
  errorMessage?: string;
}

export interface CertificateIssuanceParams {
  enrollmentId: string;
  userId: string;
  courseId: string;
  recipientName: string;
  courseTitle: string;
  completionDate: Date;
}

export interface CertificateUpdateParams {
  status?: CertificateStatus;
  pdfStorageKey?: string;
}
