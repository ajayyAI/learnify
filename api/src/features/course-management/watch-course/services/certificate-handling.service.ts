import { getErrorMessage, getErrorStack } from '@/core/utils';
import { CertificateService } from '@/features/certificate/certificate.service';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { EnrollmentStatus, Prisma } from '@prisma/client';

/**
 * Service responsible for certificate-related operations in the context of course completion
 */
@Injectable()
export class CertificateHandlingService {
  private readonly logger = new Logger(CertificateHandlingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly certificateService: CertificateService,
  ) {}

  /**
   * Asynchronously check and issue certificate without blocking the main flow
   * @param enrollmentId - Enrollment ID
   */
  checkAndIssueCertificateAsync(enrollmentId: string): void {
    // Execute certificate check in the background
    this.checkAndIssueCertificate(enrollmentId).catch((error) => {
      this.logger.error(
        `Async certificate issuance failed for enrollment ${enrollmentId}: ${error.message}`,
        error.stack,
      );
    });
  }

  /**
   * Check if a certificate should be issued and issue it if needed
   * @param enrollmentId - Enrollment ID
   * @returns Promise that resolves when certificate check is complete
   * @throws Error if certificate issuance fails
   */
  async checkAndIssueCertificate(
    enrollmentId: string,
    prismaClient?: Prisma.TransactionClient,
  ): Promise<void> {
    const client = prismaClient || this.prisma;

    // First check if a certificate already exists to avoid unnecessary processing
    const existingCertificate = await client.certificate.findFirst({
      where: { enrollmentId },
      select: { id: true },
    });

    if (existingCertificate) {
      this.logger.debug(
        `Certificate already exists for enrollment ${enrollmentId}`,
      );
      return;
    }

    try {
      // Get enrollment details to verify eligibility
      const enrollment = await client.enrollment.findUnique({
        where: { id: enrollmentId },
        select: {
          id: true,
          userId: true,
          courseId: true,
          status: true,
          progressPercentage: true,
        },
      });

      if (!enrollment) {
        throw new NotFoundException(`Enrollment ${enrollmentId} not found`);
      }

      // Double-check that enrollment is eligible for certificate
      if (
        enrollment.status !== EnrollmentStatus.COMPLETED ||
        enrollment.progressPercentage < 100
      ) {
        this.logger.warn(
          `Certificate requested for incomplete enrollment ${enrollmentId} ` +
            `(status: ${enrollment.status}, progress: ${enrollment.progressPercentage}%)`,
        );
        return; // Don't issue certificate for incomplete enrollments
      }

      // Use the certificate service to issue the certificate
      // This avoids duplicating logic and ensures consistent certificate generation
      await this.certificateService.checkAndIssueCertificate(enrollmentId);

      this.logger.log(
        `Certificate successfully issued for enrollment ${enrollmentId}`,
      );
    } catch (error) {
      this.logger.error(
        `Error issuing certificate for enrollment ${enrollmentId}: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );

      // Rethrow the error with a more specific message
      throw new Error(`Certificate issuance failed: ${getErrorMessage(error)}`);
    }
  }
}
