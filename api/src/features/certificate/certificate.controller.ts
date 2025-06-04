import {
  CurrentUser,
  Public,
  Roles,
  SkipResponseInterceptor,
} from '@/core/decorators';
import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Logger,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
  Res,
  StreamableFile,
} from '@nestjs/common';
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CertificateStatus, UserRole } from '@prisma/client';
import type { Request, Response } from 'express';
import { ZodValidationPipe } from 'nestjs-zod';
import puppeteer from 'puppeteer';
import { CertificateService } from './certificate.service';
import {
  GenerateCertificateDto,
  GenerateCertificateSchema,
  RevokeCertificateDto,
  RevokeCertificateSchema,
  UpdateCertificateStatusDto,
  UpdateCertificateStatusSchema,
  type VerifyCertificateDto,
  VerifyCertificateSchema,
} from './dto/certificate.dto';
import {
  CertificateData,
  CertificateVerificationResult,
} from './interfaces/certificate.interface';
import { CertificateRepository } from './repository/certificate.repository';
import { PdfService } from './services/pdf.service';
import { getCertificateHtml } from './services/templates/certificate-template';

@ApiTags('certificates')
@Controller({
  path: 'certificates',
  version: '1',
})
export class CertificateController {
  private readonly logger = new Logger(CertificateController.name);
  constructor(
    private readonly certificateService: CertificateService,
    private readonly certificateRepository: CertificateRepository,
    private readonly pdfService: PdfService,
  ) {}

  /**
   * Get certificate by ID
   */
  @Get('/:id')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR, UserRole.STUDENT)
  @ApiOperation({
    summary: 'Get certificate by ID',
  })
  @ApiParam({ name: 'id', description: 'Certificate ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Certificate details',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Certificate not found',
  })
  async getCertificateById(
    @Param('id') id: string,
    @CurrentUser() user: { id: string; role: UserRole },
  ): Promise<CertificateData> {
    const certificate = await this.certificateService.getCertificateById(id);

    // Only allow access to certificate owner or admins
    if (certificate.userId !== user.id && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException(
        'You do not have permission to access this certificate',
      );
    }

    return certificate;
  }

  /**
   * Get user certificates
   */
  @Get('/user/certificates')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR, UserRole.STUDENT)
  @ApiOperation({
    summary: 'Get all certificates for the current user',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'List of user certificates',
  })
  async getUserCertificates(
    @CurrentUser() user: { id: string; role: UserRole },
  ): Promise<CertificateData[]> {
    return await this.certificateService.getUserCertificates(user.id);
  }

  /**
   * View certificate by public view ID (publicly accessible)
   */
  @Public()
  @Get('/view/:publicViewId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'View certificate by public view ID',
  })
  @ApiParam({ name: 'publicViewId', description: 'Certificate public view ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Certificate details',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Certificate not found',
  })
  async viewCertificate(
    @Param('publicViewId') publicViewId: string,
  ): Promise<CertificateData> {
    return await this.certificateService.getCertificateByPublicViewId(
      publicViewId,
    );
  }

  /**
   * Verify certificate
   */
  @Public()
  @Post('/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify certificate by serial number or public view ID',
  })
  @ApiBody({ description: 'Verification parameters' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Certificate verification result',
  })
  async verifyCertificate(
    @Body(new ZodValidationPipe(VerifyCertificateSchema))
    verifyDto: VerifyCertificateDto,
  ): Promise<CertificateVerificationResult> {
    return await this.certificateService.verifyCertificate(
      verifyDto.serialNumber,
      verifyDto.publicViewId,
    );
  }

  /**
   * Generate certificate (admin only)
   */
  @Roles(UserRole.ADMIN)
  @Post('/generate')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Generate certificate for a completed course enrollment',
  })
  @ApiBody({ type: GenerateCertificateDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Certificate generated successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Enrollment not found',
  })
  async generateCertificate(
    @Body(new ZodValidationPipe(GenerateCertificateSchema))
    generateDto: GenerateCertificateDto,
  ): Promise<CertificateData> {
    return await this.certificateService.issueCertificate(
      generateDto.enrollmentId,
    );
  }

  /**
   * Update certificate status (admin only)
   */
  @Roles(UserRole.ADMIN)
  @Patch('/:id/status')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Update certificate status',
  })
  @ApiParam({ name: 'id', description: 'Certificate ID' })
  @ApiBody({ type: UpdateCertificateStatusDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Certificate status updated successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Certificate not found',
  })
  async updateCertificateStatus(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateCertificateStatusSchema))
    updateDto: UpdateCertificateStatusDto,
  ): Promise<CertificateData> {
    return await this.certificateService.updateCertificateStatus(
      id,
      updateDto.status,
      updateDto.reason,
    );
  }

  /**
   * Revoke certificate (admin only)
   */
  @Roles(UserRole.ADMIN)
  @Patch('/:id/revoke')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Revoke certificate',
  })
  @ApiParam({ name: 'id', description: 'Certificate ID' })
  @ApiBody({ type: RevokeCertificateDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Certificate revoked successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Certificate not found',
  })
  async revokeCertificate(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(RevokeCertificateSchema))
    revokeDto: RevokeCertificateDto,
  ): Promise<CertificateData> {
    return await this.certificateService.updateCertificateStatus(
      id,
      CertificateStatus.REVOKED,
      revokeDto.revocationReason,
    );
  }

  /**
   * Generate PDF for a certificate
   */
  @Roles(UserRole.ADMIN)
  @Post('/:id/pdf')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Generate PDF for a certificate',
  })
  @ApiParam({ name: 'id', description: 'Certificate ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'PDF generated successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Certificate not found',
  })
  async generatePdf(@Param('id') id: string): Promise<CertificateData> {
    // First get the certificate data
    await this.certificateService.getCertificateById(id);

    // Get the actual Certificate entity from the repository
    const certificate = await this.certificateRepository.findById(id);
    if (!certificate) {
      throw new NotFoundException(`Certificate with ID ${id} not found`);
    }

    // Generate the PDF
    await this.pdfService.generatePdf(certificate);

    // Return the updated certificate data
    return await this.certificateService.getCertificateById(id);
  }

  /**
   * Download certificate PDF
   */
  @Get('/:id/pdf')
  @SkipResponseInterceptor()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Download certificate PDF',
  })
  @ApiParam({ name: 'id', description: 'Certificate ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Certificate PDF',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Certificate not found',
  })
  async downloadPdf(
    @Param('id') id: string,
    @CurrentUser() user: { id: string; role: UserRole },
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    // First check if user has access to this certificate
    const certificate = await this.certificateService.getCertificateById(id);

    // Only allow access to certificate owner or admins
    if (certificate.userId !== user.id && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException(
        'You do not have permission to access this certificate',
      );
    }

    // Get the PDF buffer
    const pdfBuffer = await this.pdfService.getPdfBuffer(id);

    // Set filename with certificate info
    const filename = `certificate-${certificate.serialNumber}.pdf`;

    // Set proper headers for PDF content
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': pdfBuffer.length,
    });

    return new StreamableFile(pdfBuffer);
  }

  /**
   * Download certificate PDF by public view ID (publicly accessible)
   */
  @Public()
  @SkipResponseInterceptor()
  @Get('/public/:publicViewId/pdf')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Download certificate PDF by public view ID',
  })
  @ApiParam({ name: 'publicViewId', description: 'Certificate public view ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Certificate PDF',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Certificate not found',
  })
  async downloadPublicPdf(
    @Param('publicViewId') publicViewId: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    // Get certificate by public view ID
    const certificate =
      await this.certificateService.getCertificateByPublicViewId(publicViewId);

    // Get the PDF buffer
    const pdfBuffer = await this.pdfService.getPdfBuffer(certificate.id);

    // Set filename with certificate info
    const filename = `certificate-${certificate.serialNumber}.pdf`;

    // Set proper headers for PDF content
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': pdfBuffer.length,
    });

    return new StreamableFile(pdfBuffer);
  }

  /**
   * Get certificate as image (JPEG)
   * This endpoint renders the certificate and returns it as an image directly
   */
  @Get('/:id/image')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR, UserRole.STUDENT)
  @SkipResponseInterceptor()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get certificate as JPEG image',
  })
  @ApiParam({ name: 'id', description: 'Certificate ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Certificate image',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Certificate not found',
  })
  async getCertificateImage(
    @Param('id') id: string,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    // Get the certificate entity
    const certificate = await this.certificateRepository.findById(id);
    if (!certificate) {
      throw new NotFoundException(`Certificate with ID ${id} not found`);
    }

    // Get the organization name from the certificate or use a default
    const organizationName = certificate.issuerName || 'Learnify';

    const courseInstructors =
      await this.certificateService.getCourseInstructors(certificate.courseId);
    const instructorNames = courseInstructors.map((ci) => ci.instructor.name);
    const instructorsString = instructorNames.join(', ');

    // Generate the HTML content
    const htmlContent = getCertificateHtml(
      certificate,
      organizationName,
      instructorsString,
    );

    // Launch browser to render the certificate
    const browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
      ],
      defaultViewport: { width: 1200, height: 842 }, // A4 landscape dimensions
    });

    try {
      const page = await browser.newPage();
      await page.setDefaultNavigationTimeout(30000);

      // Load the HTML content
      await page.setContent(htmlContent, {
        waitUntil: ['networkidle0', 'domcontentloaded'],
        timeout: 20000,
      });

      // Capture screenshot as JPEG
      const imageBuffer = await page.screenshot({
        type: 'jpeg',
        quality: 95,
        fullPage: true,
        omitBackground: false,
      });

      // Set appropriate headers
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader(
        'Content-Disposition',
        `inline; filename="certificate-${certificate.serialNumber}.jpg"`,
      );
      res.setHeader('Cache-Control', 'public, max-age=86400'); // Cache for 24 hours

      const origin = req.headers.origin;

      if (origin) {
        // Set the specific origin that made the request
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
        res.setHeader(
          'Access-Control-Allow-Headers',
          'Content-Type, Authorization, Cookie',
        );
        res.setHeader('Access-Control-Allow-Credentials', 'true');

        // Set Timing-Allow-Origin to the same origin
        res.setHeader('Timing-Allow-Origin', origin);
      } else {
        // Fallback for requests without origin (direct browser access)
        res.setHeader('Access-Control-Allow-Origin', '*');
      }

      // Cross-Origin Resource Policy headers
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.setHeader('Vary', 'Origin'); // Important for caching with different origins

      // Send the image
      res.send(imageBuffer);
    } catch (error) {
      this.logger.error(
        `Error generating certificate image for ID ${id}: ${error.message}`,
        error.stack,
      );
      throw error;
    } finally {
      // Ensure browser is closed to prevent resource leaks
      await browser.close();
    }
  }
}
