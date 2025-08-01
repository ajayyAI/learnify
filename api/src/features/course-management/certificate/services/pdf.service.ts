import { AppConfigService } from '@/core/config/config.service';
import { generateCertificateKey } from '@/core/utils/r2-object-key.util';
import { R2Service } from '@/features/r2/r2.service';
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
    private readonly r2Service: R2Service,
    private readonly certificateRepository: CertificateRepository,
    private readonly prisma: PrismaService,
  ) {
    // Use public bucket for certificates so they can be easily shared and viewed
    this.bucketName = this.configService.get('R2_PUBLIC_ASSET_BUCKET');
    this.organizationName =
      this.configService.get('ORGANIZATION_NAME') || 'Learnify';

    // Initialize PDFKit generator
    this.pdfkitGenerator = new PdfkitCertificateGenerator();
    this.logger.log(
      'Using PDFKit for certificate generation with public bucket',
    );
  }

  /**
   * Generate a PDF certificate and store it in R2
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

      // Store PDF in R2
      const objectKey = generateCertificateKey(
        certificateId,
        `certificate-${certificateId}.pdf`,
      );
      await this.storePdfInR2(pdfBuffer, objectKey);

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
   * Get a certificate PDF URL for viewing (inline display)
   * @param certificateId ID of the certificate
   * @returns Public URL for viewing the certificate PDF
   */
  async getCertificateViewUrl(certificateId: string): Promise<string> {
    const storageKey = await this.ensureCertificatePdfExists(certificateId);

    return await this.r2Service.generateViewUrl({
      objectKey: storageKey,
      bucketName: this.bucketName,
      expirySeconds: 24 * 60 * 60, // 24 hours validity for viewing
    });
  }

  /**
   * Get a certificate PDF URL for downloading
   * @param certificateId ID of the certificate
   * @returns Download URL with proper headers
   */
  async getCertificateDownloadUrl(certificateId: string): Promise<string> {
    const storageKey = await this.ensureCertificatePdfExists(certificateId);

    return await this.r2Service.generateDownloadUrl({
      bucketName: this.bucketName,
      objectKey: storageKey,
      fileName: `certificate-${certificateId}.pdf`,
      expirySeconds: 3600,
    });
  }

  /**
   * Ensure certificate PDF exists and return storage key
   * @param certificateId ID of the certificate
   * @returns Storage key of the certificate PDF
   */
  private async ensureCertificatePdfExists(
    certificateId: string,
  ): Promise<string> {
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

    // Ensure the file exists in R2 (generate if missing)
    try {
      await this.r2Service.getObjectMetadata(storageKey, this.bucketName);
    } catch (r2Err) {
      this.logger.warn(
        `PDF object not found in R2, regenerating: ${r2Err.message}`,
      );
      const updatedCert =
        await this.generateAndStoreCertificatePdf(certificateId);
      storageKey = updatedCert.pdfStorageKey as string;
    }

    return storageKey;
  }

  /**
   * Store PDF buffer in R2
   * @param pdfBuffer PDF buffer to store
   * @param objectKey R2 object key
   */
  private async storePdfInR2(
    pdfBuffer: Buffer,
    objectKey: string,
  ): Promise<void> {
    try {
      // Generate upload URL
      const uploadUrlResult = await this.r2Service.generateUploadUrl({
        bucketName: this.bucketName,
        objectKey,
        contentType: 'application/pdf',
        contentLength: pdfBuffer.length,
      });

      // Upload PDF to R2
      const response = await fetch(uploadUrlResult.url, {
        method: 'PUT',
        body: pdfBuffer,
        headers: {
          'Content-Type': 'application/pdf',
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to upload PDF to R2: ${response.statusText}`);
      }

      this.logger.log(`PDF uploaded to R2: ${objectKey}`);
    } catch (error) {
      this.logger.error(
        `Failed to store PDF in R2: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}
