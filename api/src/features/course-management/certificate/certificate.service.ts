import { AppConfigService } from '@/core/config/config.service';
import { EmailService } from '@/infrastructure/email/email.service';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  Certificate,
  CertificateStatus,
  Enrollment,
  EnrollmentStatus,
  User,
} from '@prisma/client';
import {
  CertificateData,
  CertificateIssuanceParams,
} from './interfaces/certificate.interface';
import { CertificateRepository } from './repository/certificate.repository';
import { PdfService } from './services/pdf.service';

@Injectable()
export class CertificateService {
  private readonly logger = new Logger(CertificateService.name);
  private readonly baseUrl: string;

  constructor(
    private readonly certificateRepository: CertificateRepository,
    private readonly emailService: EmailService,
    private readonly prisma: PrismaService,
    private readonly pdfService: PdfService,
    private readonly configService: AppConfigService,
  ) {
    this.baseUrl =
      this.configService.get('FRONTEND_URL') || process.env.FRONTEND_URL || 'http://localhost:3000';
  }

  /**
   * Get certificate by ID
   */
  async getCertificateById(id: string): Promise<CertificateData> {
    const certificate = await this.certificateRepository.findById(id);
    if (!certificate) {
      throw new NotFoundException(`Certificate with ID ${id} not found`);
    }
    return await this.mapCertificateToData(certificate);
  }

  /**
   * Get certificates for a user
   */
  async getUserCertificates(userId: string): Promise<CertificateData[]> {
    const certificates = await this.certificateRepository.findByUserId(userId);
    return await Promise.all(
      certificates.map((cert) => this.mapCertificateToData(cert)),
    );
  }

  /**
   * Get certificate by publicViewId (public access)
   */
  async getCertificateByPublicViewId(
    publicViewId: string,
  ): Promise<CertificateData> {
    const certificate =
      await this.certificateRepository.findByPublicViewId(publicViewId);
    if (!certificate) {
      throw new NotFoundException(
        `Certificate with publicViewId ${publicViewId} not found`,
      );
    }
    return await this.mapCertificateToData(certificate);
  }

  /**
   * Issue a certificate for a completed course
   */
  async issueCertificate(enrollmentId: string): Promise<CertificateData> {
    // Check if certificate already exists
    const existingCertificate =
      await this.certificateRepository.findByEnrollmentId(enrollmentId);

    if (existingCertificate) {
      return await this.mapCertificateToData(existingCertificate);
    }

    // Get enrollment details with user email
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id: enrollmentId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        course: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    if (!enrollment) {
      throw new NotFoundException(
        `Enrollment with ID ${enrollmentId} not found`,
      );
    }
    if (enrollment.status !== EnrollmentStatus.COMPLETED) {
      throw new BadRequestException(
        `Enrollment ${enrollmentId} is not completed`,
      );
    }

    // Prepare certificate issuance params
    const params: CertificateIssuanceParams = {
      enrollmentId,
      userId: enrollment.userId,
      courseId: enrollment.courseId,
      recipientName: enrollment.user.name,
      courseTitle: enrollment.course.title,
      completionDate: enrollment.completedAt || new Date(),
    };

    // Create certificate
    const certificate = await this.certificateRepository.create(params);

    // Send certificate email notification
    await this.sendCertificateEmail(certificate, enrollment);

    // Generate PDF for the certificate
    try {
      await this.pdfService.generateAndStoreCertificatePdf(certificate.id);

      this.logger.log(`PDF generated for certificate ID: ${certificate.id}`);
    } catch (error) {
      this.logger.error(
        `Failed to generate PDF for certificate ID: ${certificate.id}. Error: ${error.message}`,
        error.stack,
      );
    }

    return await this.mapCertificateToData(certificate);
  }

  /**
   * Update certificate status
   */
  async revokeCertificateStatus(
    id: string,
    revocationReason?: string,
  ): Promise<CertificateData> {
    const certificate = await this.certificateRepository.findById(id);
    if (!certificate) {
      throw new NotFoundException(`Certificate with ID ${id} not found`);
    }

    if (certificate.status === CertificateStatus.REVOKED) {
      throw new BadRequestException('Certificate is already revoked');
    }

    if (!revocationReason) {
      throw new BadRequestException('Revocation reason is required');
    }

    const updatedCertificate = await this.certificateRepository.revoke(
      id,
      revocationReason,
    );
    return await this.mapCertificateToData(updatedCertificate);
  }

  /**
   * Check if a course is completed and issue a certificate if needed
   * This is called when lesson progress is updated
   */
  async checkAndIssueCertificate(
    enrollmentId: string,
  ): Promise<CertificateData | null> {
    try {
      // Check if certificate already exists
      const existingCertificate =
        await this.certificateRepository.findByEnrollmentId(enrollmentId);
      if (existingCertificate) {
        return await this.mapCertificateToData(existingCertificate);
      }

      // Get enrollment details
      const enrollment = await this.prisma.enrollment.findUnique({
        where: { id: enrollmentId },
        select: {
          id: true,
          userId: true,
          courseId: true,
          status: true,
          progressPercentage: true,
          completedAt: true,
        },
      });

      if (!enrollment) {
        return null;
      }

      // Check if enrollment is completed (100% progress)
      if (
        enrollment.progressPercentage < 100 ||
        enrollment.status !== EnrollmentStatus.COMPLETED
      ) {
        return null; // Not completed yet
      }

      // Issue certificate
      return await this.issueCertificate(enrollmentId);
    } catch (error) {
      this.logger.error(
        `Error checking/issuing certificate: ${error.message}`,
        error.stack,
      );
      return null;
    }
  }

  /**
   * Send notification about certificate issuance
   */
  private async sendCertificateEmail(
    certificate: Certificate,
    enrollment: Enrollment & {
      user: Pick<User, 'id' | 'name' | 'email'>;
      course: { id: string; title: string };
    },
  ): Promise<void> {
    try {
      if (!enrollment.user.email) {
        this.logger.warn(
          `User ${enrollment.userId} has no email, cannot send certificate notification`,
        );
        return;
      }

      const certificateUrl = `${this.baseUrl}/certificates/${certificate.id}`;

      await this.emailService.sendCertificateReadyEmail({
        to: enrollment.user.email,
        userName: enrollment.user.name,
        courseTitle: enrollment.course.title,
        certificateUrl,
      });

      this.logger.log(`Certificate email sent to ${enrollment.user.email}`);
    } catch (error) {
      this.logger.error(
        `Error sending certificate email: ${error.message}`,
        error.stack,
      );
      // Don't throw, just log the error
    }
  }

  private async mapCertificateToData(
    certificate: Certificate,
  ): Promise<CertificateData> {
    // Generate PDF view URL for inline display (not download)
    let pdfUrl: string | undefined;
    if (certificate.pdfStorageKey) {
      try {
        pdfUrl = await this.pdfService.getCertificateViewUrl(certificate.id);
      } catch (err) {
        this.logger.warn(
          `Failed to generate PDF view URL for certificate ${certificate.id}: ${err.message}`,
        );
      }
    }

    return {
      id: certificate.id,
      userId: certificate.userId,
      enrollmentId: certificate.enrollmentId,
      courseId: certificate.courseId,
      courseTitle: certificate.courseTitle,
      recipientName: certificate.recipientName,
      serialNumber: certificate.serialNumber,
      publicViewId: certificate.publicViewId,
      completionDate: certificate.completionDate,
      issuerName: certificate.issuerName,
      status: certificate.status,
      issuedAt: certificate.issuedAt,
      revocationReason: certificate.revocationReason,
      pdfUrl,
    };
  }
}
