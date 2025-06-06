import { AppConfigService } from '@/core/config/config.service';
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
} from '@prisma/client';
import { NotificationService } from '../notification/notification.service';
import {
  CertificateData,
  CertificateIssuanceParams,
  CertificateUpdateParams,
  CertificateVerificationResult,
} from './interfaces/certificate.interface';
import { CertificateRepository } from './repository/certificate.repository';

@Injectable()
export class CertificateService {
  private readonly logger = new Logger(CertificateService.name);
  private readonly baseUrl: string;

  constructor(
    private readonly certificateRepository: CertificateRepository,
    private readonly notificationService: NotificationService,
    private readonly prisma: PrismaService,
    private readonly configService: AppConfigService,
  ) {
    this.baseUrl =
      this.configService.get('FRONTEND_URL') || 'https://learnify.io';
  }

  /**
   * Get certificate by ID
   */
  async getCertificateById(id: string): Promise<CertificateData> {
    const certificate = await this.certificateRepository.findById(id);
    if (!certificate) {
      throw new NotFoundException(`Certificate with ID ${id} not found`);
    }
    return this.mapCertificateToData(certificate);
  }

  /**
   * Get certificate by serial number
   */
  async getCertificateBySerialNumber(
    serialNumber: string,
  ): Promise<CertificateData> {
    const certificate =
      await this.certificateRepository.findBySerialNumber(serialNumber);
    if (!certificate) {
      throw new NotFoundException(
        `Certificate with serial number ${serialNumber} not found`,
      );
    }
    return this.mapCertificateToData(certificate);
  }

  /**
   * Get certificate by public view ID
   */
  async getCertificateByPublicViewId(
    publicViewId: string,
  ): Promise<CertificateData> {
    const certificate =
      await this.certificateRepository.findByPublicViewId(publicViewId);
    if (!certificate) {
      throw new NotFoundException(
        `Certificate with public view ID ${publicViewId} not found`,
      );
    }

    return this.mapCertificateToData(certificate);
  }

  /**
   * Get certificates for a user
   */
  async getUserCertificates(userId: string): Promise<CertificateData[]> {
    const certificates = await this.certificateRepository.findByUserId(userId);
    return certificates.map((cert) => this.mapCertificateToData(cert));
  }

  /**
   * Verify a certificate by serial number or public view ID
   */
  async verifyCertificate(
    serialNumber?: string,
    publicViewId?: string,
  ): Promise<CertificateVerificationResult> {
    try {
      let certificate: Certificate | null = null;

      if (serialNumber) {
        certificate =
          await this.certificateRepository.findBySerialNumber(serialNumber);
      } else if (publicViewId) {
        certificate =
          await this.certificateRepository.findByPublicViewId(publicViewId);
      }

      if (!certificate) {
        return {
          isValid: false,
          errorMessage: 'Certificate not found',
        };
      }
      // Check if certificate is valid
      const isValid = certificate.status === CertificateStatus.ISSUED;

      if (certificate.status === CertificateStatus.REVOKED) {
        return {
          isValid: false,
          certificate: this.mapCertificateToData(certificate),
          errorMessage: `Certificate has been revoked: ${certificate.revocationReason || 'No reason provided'}`,
        };
      }

      return {
        isValid,
        certificate: isValid
          ? this.mapCertificateToData(certificate)
          : undefined,
        errorMessage: isValid ? undefined : 'Certificate is not valid',
      };
    } catch (error) {
      this.logger.error(
        `Error verifying certificate: ${error.message}`,
        error.stack,
      );
      return {
        isValid: false,
        errorMessage: 'Error verifying certificate',
      };
    }
  }

  /**
   * Issue a certificate for a completed course
   */
  async issueCertificate(enrollmentId: string): Promise<CertificateData> {
    // Check if certificate already exists
    const existingCertificate =
      await this.certificateRepository.findByEnrollmentId(enrollmentId);
    if (existingCertificate) {
      return this.mapCertificateToData(existingCertificate);
    }

    // Get enrollment details
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id: enrollmentId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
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

    // Get course instructors
    const courseInstructors = await this.getCourseInstructors(
      enrollment.courseId,
    );

    if (!enrollment) {
      throw new NotFoundException(
        `Enrollment with ID ${enrollmentId} not found`,
      );
    }

    // Check if enrollment is completed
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

    // Format instructors list
    const instructorNames = courseInstructors.map((ci) => ci.instructor.name);
    const instructorsString = instructorNames.join(', ');

    // Create certificate
    const certificate = await this.certificateRepository.create(params);

    // Generate PDF with instructors
    if (certificate.id) {
      // This will be handled by the PDF service which should use the instructors
      // We'll update the PDF service to use the instructors parameter
      this.logger.log(
        `Certificate ${certificate.id} created with instructors: ${instructorsString}`,
      );
    }

    // Send notification
    await this.sendCertificateNotification(certificate, enrollment);

    return this.mapCertificateToData(certificate);
  }

  /**
   * Update certificate status
   */
  async updateCertificateStatus(
    id: string,
    status: CertificateStatus,
    reason?: string,
  ): Promise<CertificateData> {
    const certificate = await this.certificateRepository.findById(id);
    if (!certificate) {
      throw new NotFoundException(`Certificate with ID ${id} not found`);
    }

    if (status === CertificateStatus.REVOKED) {
      if (!reason) {
        throw new Error('Revocation reason is required');
      }
      const updatedCertificate = await this.certificateRepository.revoke(
        id,
        reason,
      );
      return this.mapCertificateToData(updatedCertificate);
    }

    const params: CertificateUpdateParams = { status };
    const updatedCertificate = await this.certificateRepository.update(
      id,
      params,
    );
    return this.mapCertificateToData(updatedCertificate);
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
        return null; // Certificate already issued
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
  private async sendCertificateNotification(
    certificate: Certificate,
    enrollment: Enrollment & {
      user: { id: string; name: string };
      course: { id: string; title: string };
    },
  ): Promise<void> {
    try {
      const certificateUrl = `${this.baseUrl}/verify-certificate?id=${certificate.publicViewId}`;

      await this.notificationService.sendCertificateReadyNotification(
        enrollment.userId,
        certificate.id,
        {
          userName: enrollment.user.name,
          courseTitle: enrollment.course.title,
          certificateUrl,
        },
      );
    } catch (error) {
      this.logger.error(
        `Error sending certificate notification: ${error.message}`,
        error.stack,
      );
      // Don't throw, just log the error
    }
  }

  /**
   * Map Certificate entity to CertificateData interface
   * @param certificate Certificate entity from database
   * @returns CertificateData object with formatted URLs
   */
  /**
   * Get course instructors ordered by role
   * @param courseId Course ID to get instructors for
   * @returns Array of course instructors with their roles and names
   */
  async getCourseInstructors(courseId: string) {
    return await this.prisma.courseInstructor.findMany({
      where: {
        courseId,
        status: 'ACCEPTED',
      },
      select: {
        role: true,
        instructor: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        role: 'asc', // LEAD instructors first, then CO_INSTRUCTOR, then TEACHING_ASSISTANT
      },
    });
  }

  private mapCertificateToData(certificate: Certificate): CertificateData {
    const publicViewUrl = `${this.baseUrl}/verify-certificate?id=${certificate.publicViewId}`;

    // Generate PDF URL
    const pdfUrl = certificate.pdfStorageKey
      ? `${this.baseUrl}/api/v1/certificates/${certificate.id}/pdf`
      : undefined;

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
      publicViewUrl,
      pdfUrl,
    };
  }
}
