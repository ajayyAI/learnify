import { CurrentUser, Roles } from '@/core/decorators';
import {
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Logger,
  Param,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Public } from '@thallesp/nestjs-better-auth';
import { CertificateService } from './certificate.service';
import { CertificateData } from './interfaces/certificate.interface';
import { PdfService } from './services/pdf.service';

@ApiTags('certificates')
@Controller({
  path: 'certificates',
  version: '1',
})
export class CertificateController {
  private readonly logger = new Logger(CertificateController.name);

  constructor(
    private readonly certificateService: CertificateService,
    private readonly pdfService: PdfService,
  ) {}

  /**
   * Get certificate by ID
   */
  @Get('/:id')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.STUDENT, UserRole.INSTRUCTOR)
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
  @Roles(UserRole.STUDENT, UserRole.INSTRUCTOR)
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
   * Get certificate PDF view URL (for inline display)
   */
  @Get('/:id/view')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.STUDENT, UserRole.INSTRUCTOR)
  @ApiOperation({
    summary: 'Get certificate PDF view URL for inline display',
  })
  @ApiParam({ name: 'id', description: 'Certificate ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'PDF view URL for inline display',
  })
  async getCertificateView(
    @Param('id') id: string,
    @CurrentUser() user: { id: string; role: UserRole },
  ): Promise<{ url: string }> {
    // First check if user has access to this certificate
    const certificate = await this.certificateService.getCertificateById(id);

    // Only allow access to certificate owner or admins
    if (certificate.userId !== user.id && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException(
        'You do not have permission to access this certificate',
      );
    }

    try {
      const url = await this.pdfService.getCertificateViewUrl(id);
      return { url };
    } catch (error) {
      this.logger.error(
        `Error generating certificate view URL: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Get certificate PDF download URL
   */
  @Get('/:id/download')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.STUDENT, UserRole.INSTRUCTOR)
  @ApiOperation({
    summary: 'Get certificate PDF download URL',
  })
  @ApiParam({ name: 'id', description: 'Certificate ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'PDF download URL with proper headers',
  })
  async getCertificateDownload(
    @Param('id') id: string,
    @CurrentUser() user: { id: string; role: UserRole },
  ): Promise<{ url: string }> {
    // First check if user has access to this certificate
    const certificate = await this.certificateService.getCertificateById(id);

    // Only allow access to certificate owner or admins
    if (certificate.userId !== user.id && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException(
        'You do not have permission to access this certificate',
      );
    }

    try {
      const url = await this.pdfService.getCertificateDownloadUrl(id);
      return { url };
    } catch (error) {
      this.logger.error(
        `Error generating certificate download URL: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Public endpoint to fetch certificate data by publicViewId (no auth required)
   */
  @Public()
  @Get('/public/:publicViewId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get certificate by publicViewId (public)' })
  @ApiParam({ name: 'publicViewId', description: 'Public view ID' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Certificate details' })
  async getCertificateByPublicViewId(
    @Param('publicViewId') publicViewId: string,
  ): Promise<CertificateData> {
    return await this.certificateService.getCertificateByPublicViewId(
      publicViewId,
    );
  }
}
