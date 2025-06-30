import { AppConfigService } from '@/core/config/config.service';
import { generateCertificateKey } from '@/core/utils/s3-object-key.util';
import { S3Service } from '@/features/s3/s3.service';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Certificate } from '@prisma/client';
import { CertificateRepository } from '../repository/certificate.repository';
import { getCourseInstructorNames } from '../utils/course-instructor.util';
import { PdfkitCertificateGenerator } from './pdfkit-certificate-generator';

/**
 * Service for generating and managing PDF certificates
 */
@Injectable()
export class PdfService {
  private readonly logger = new Logger(PdfService.name);
  private readonly bucketName: string;
  private readonly organizationName: string;
  private readonly pdfkitGenerator: PdfkitCertificateGenerator;

  constructor(
    private readonly configService: AppConfigService,
    private readonly s3Service: S3Service,
    private readonly certificateRepository: CertificateRepository,
    private readonly prisma: PrismaService,
  ) {
    this.bucketName = this.configService.get('AWS_PRIVATE_ASSET_BUCKET');
    this.organizationName =
      this.configService.get('ORGANIZATION_NAME') || 'Learnify';

    // Initialize PDFKit generator
    this.pdfkitGenerator = new PdfkitCertificateGenerator();
    this.logger.log('Using PDFKit for certificate generation');
  }

  /**
   * Generate a PDF certificate and store it in S3
   * @param certificateId ID of the certificate to generate PDF for
   * @returns The updated certificate with PDF storage key
   */
  async generateAndStoreCertificatePdf(
    certificateId: string,
  ): Promise<Certificate> {
    try {
      // Get certificate data
      const certificate =
        await this.certificateRepository.findById(certificateId);
      if (!certificate) {
        throw new NotFoundException(
          `Certificate with ID ${certificateId} not found`,
        );
      }

      // Get instructors for the certificate
      const instructorsArr = await getCourseInstructorNames(
        this.prisma,
        certificate.courseId,
      );
      const instructors = instructorsArr.join(', ');

      // Generate PDF using PDFKit
      this.logger.log(
        `Generating PDF for certificate ${certificate.id} using PDFKit`,
      );
      const pdfBuffer = await this.pdfkitGenerator.generatePdf(
        certificate,
        this.organizationName,
        instructors,
      );

      // Store PDF in S3
      const objectKey = generateCertificateKey(
        certificateId,
        `certificate-${certificateId}.pdf`,
      );
      await this.storePdfInS3(pdfBuffer, objectKey);

      // Update certificate with PDF storage key
      const updatedCertificate = await this.certificateRepository.update(
        certificateId,
        {
          pdfStorageKey: objectKey,
        },
      );

      this.logger.log(
        `Certificate PDF generated and stored for certificate ID: ${certificateId}`,
      );
      return updatedCertificate;
    } catch (error) {
      this.logger.error(
        `Failed to generate and store certificate PDF: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Get a pre-signed download URL for a certificate PDF. If the PDF is not yet generated, it will be generated and
   * uploaded first.
   * @param certificateId ID of the certificate
   * @returns Pre-signed S3 download URL
   */
  async getCertificateDownloadUrl(certificateId: string): Promise<string> {
    // Fetch certificate
    const certificate =
      await this.certificateRepository.findById(certificateId);
    if (!certificate) {
      throw new NotFoundException(
        `Certificate with ID ${certificateId} not found`,
      );
    }

    // If PDF not generated, generate and store it first
    let storageKey = certificate.pdfStorageKey;
    if (!storageKey) {
      this.logger.log(
        `PDF not found for certificate ${certificateId}, generating now.`,
      );
      const updatedCert =
        await this.generateAndStoreCertificatePdf(certificateId);
      storageKey = updatedCert.pdfStorageKey as string;
    }

    // Ensure the file exists in S3 (generate if missing)
    try {
      await this.s3Service.getObjectMetadata(storageKey, this.bucketName);
    } catch (s3Err) {
      this.logger.warn(
        `PDF object not found in S3, regenerating: ${s3Err.message}`,
      );
      const updatedCert =
        await this.generateAndStoreCertificatePdf(certificateId);
      storageKey = updatedCert.pdfStorageKey as string;
    }

    // Generate and return CloudFront signed URL
    const { signedUrl } = this.s3Service.generateCloudFrontSignedUrl({
      objectKey: storageKey,
      fileName: `certificate-${certificateId}.pdf`,
      expirySeconds: 60 * 60, // 1 hour validity
    });

    return signedUrl;
  }

  /**
   * Store PDF buffer in S3
   * @param pdfBuffer PDF buffer to store
   * @param objectKey S3 object key
   */
  private async storePdfInS3(
    pdfBuffer: Buffer,
    objectKey: string,
  ): Promise<void> {
    try {
      // Generate upload URL
      const uploadUrlResult = await this.s3Service.generateUploadUrl({
        bucketName: this.bucketName,
        objectKey,
        contentType: 'application/pdf',
        contentLength: pdfBuffer.length,
      });

      // Upload PDF to S3
      const response = await fetch(uploadUrlResult.url, {
        method: 'PUT',
        body: pdfBuffer,
        headers: {
          'Content-Type': 'application/pdf',
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to upload PDF to S3: ${response.statusText}`);
      }

      this.logger.log(`PDF uploaded to S3: ${objectKey}`);
    } catch (error) {
      this.logger.error(
        `Failed to store PDF in S3: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}
