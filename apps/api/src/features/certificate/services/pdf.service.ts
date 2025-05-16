import { AppConfigService } from "@/core/config/config.service";
import { S3Service } from "@/features/s3/s3.service";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable, Logger } from "@nestjs/common";
import { Certificate } from "@prisma/client";
import puppeteer from "puppeteer";
import { CertificateRepository } from "../repository/certificate.repository";
import { generateCertificateObjectKey } from "../utils/certificate-key.util";
import { getCertificateHtml } from "./templates/certificate-template";

@Injectable()
export class PdfService {
  private readonly logger = new Logger(PdfService.name);
  private readonly bucketName: string;
  private readonly organizationName: string;

  constructor(
    private readonly configService: AppConfigService,
    private readonly s3Service: S3Service,
    private readonly certificateRepository: CertificateRepository,
    private readonly prisma: PrismaService,
  ) {
    this.bucketName = this.configService.get("AWS_PRIVATE_ASSET_BUCKET");
    this.organizationName = this.configService.get("ORGANIZATION_NAME");
  }

  public async generatePdf(certificate: Certificate): Promise<Certificate> {
    this.logger.log(
      `Generating PDF certificate for certificate ID: ${certificate.id}`,
    );

    // Get course instructors for the certificate
    const courseInstructors = await this.getCourseInstructors(
      certificate.courseId,
    );

    // Format instructors list
    const instructorNames = courseInstructors.map((ci) => ci.instructor.name);
    const instructorsString = instructorNames.join(", ");

    const pdfBuffer = await this.createPdfBuffer(
      certificate,
      instructorsString,
    );
    const objectKey = this.generatePdfObjectKey(certificate);
    await this.uploadPdfToS3(pdfBuffer, objectKey);

    const updatedCertificate = await this.certificateRepository.update(
      certificate.id,
      { pdfStorageKey: objectKey },
    );

    this.logger.log(
      `PDF certificate generated and stored for certificate ID: ${certificate.id} with instructors: ${instructorsString}`,
    );
    return updatedCertificate;
  }

  public async getPdfBuffer(certificateId: string): Promise<Buffer> {
    const certificate =
      await this.certificateRepository.findById(certificateId);
    if (!certificate) {
      throw new Error(`Certificate not found for ID: ${certificateId}`);
    }

    if (!certificate.pdfStorageKey) {
      this.logger.log(
        `PDF not found for ID ${certificateId}, generating now...`,
      );
      const updated = await this.generatePdf(certificate);
      return this.downloadPdfFromS3(updated.pdfStorageKey);
    }

    return this.downloadPdfFromS3(certificate.pdfStorageKey);
  }

  /**
   * Get course instructors for a course
   */
  private async getCourseInstructors(courseId: string) {
    try {
      // Get course instructors
      return await this.prisma.courseInstructor.findMany({
        where: {
          courseId: courseId,
          status: "ACCEPTED",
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
          role: "asc", // LEAD instructors first, then CO_INSTRUCTOR, then TEACHING_ASSISTANT
        },
      });
    } catch (error) {
      this.logger.error(
        `Error getting course instructors for course ${courseId}: ${error.message}`,
        error.stack,
      );
      return []; // Return empty array if there's an error
    }
  }

  /**
   * Create PDF buffer from certificate data
   * Optimized for production with resource management and caching
   * @param certificate Certificate entity
   * @param instructors Optional comma-separated list of instructors
   */
  private async createPdfBuffer(
    certificate: Certificate,
    instructors?: string,
  ): Promise<Buffer> {
    // Use a single browser instance with optimized settings for production
    const browser = await puppeteer.launch({
      headless: true,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage", // Prevents crashes in containerized environments
        "--disable-gpu", // Reduces resource usage
        "--disable-extensions", // Reduces memory usage
        "--disable-infobars",
        "--disable-notifications",
        "--disable-translate",
      ],
      defaultViewport: { width: 1200, height: 842 }, // A4 landscape dimensions
    });

    try {
      // Set timeout for PDF generation to prevent hanging processes
      const page = await browser.newPage();

      // Set a reasonable timeout
      await page.setDefaultNavigationTimeout(30000); // 30 seconds

      // Generate HTML content with instructors
      const html = getCertificateHtml(
        certificate,
        this.organizationName,
        instructors,
      );

      // Optimize page loading
      await page.setContent(html, {
        waitUntil: ["networkidle0", "domcontentloaded"],
        timeout: 20000, // 20 seconds
      });

      // Generate PDF with optimized settings
      const pdfData = await page.pdf({
        format: "A4",
        landscape: true,
        printBackground: true,
        margin: {
          top: "0.2in",
          right: "0.2in",
          bottom: "0.2in",
          left: "0.2in",
        },
        preferCSSPageSize: true, // Use CSS page size
        omitBackground: false, // Keep background for certificates
        timeout: 60000, // 60 seconds timeout for PDF generation
      });

      return Buffer.from(pdfData);
    } catch (error) {
      this.logger.error(
        `Error generating PDF for certificate ${certificate.id}: ${error.message}`,
        error.stack,
      );
      throw error;
    } finally {
      // Ensure browser is closed to prevent resource leaks
      await browser.close();
    }
  }

  private generatePdfObjectKey(certificate: Certificate): string {
    return generateCertificateObjectKey(
      certificate.id,
      `certificate-${certificate.serialNumber}.pdf`,
    );
  }

  private async uploadPdfToS3(
    pdfBuffer: Buffer,
    objectKey: string,
  ): Promise<void> {
    const { url } = await this.s3Service.generateUploadUrl({
      bucketName: this.bucketName,
      objectKey,
      contentType: "application/pdf",
      contentLength: pdfBuffer.length,
    });

    const res = await fetch(url, {
      method: "PUT",
      body: pdfBuffer,
      headers: { "Content-Type": "application/pdf" },
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Upload failed: ${res.statusText}. ${body}`);
    }

    this.logger.log(`PDF uploaded to S3: ${objectKey}`);
  }

  private async downloadPdfFromS3(objectKey: string): Promise<Buffer> {
    const { url } = await this.s3Service.generateDownloadUrl({
      bucketName: this.bucketName,
      objectKey,
    });
    const res = await fetch(url);
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Download failed: ${res.statusText}. ${body}`);
    }
    const arrayBuffer = await res.arrayBuffer();
    return Buffer.from(arrayBuffer);
  }
}
