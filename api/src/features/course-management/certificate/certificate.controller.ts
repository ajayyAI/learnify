import { CurrentUser, Public, Roles } from '@/core/decorators';
import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Logger,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { ZodValidationPipe } from 'nestjs-zod';
import { CertificateService } from './certificate.service';
import {
  GenerateCertificateDto,
  GenerateCertificateSchema,
  RevokeCertificateDto,
  RevokeCertificateSchema,
} from './dto/certificate.dto';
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
    return await this.certificateService.revokeCertificateStatus(
      id,
      revokeDto.revocationReason,
    );
  }

  /**
   * Get certificate PDF download URL
   */
  @Get('/:id/pdf')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR, UserRole.STUDENT)
  @ApiOperation({
    summary: 'Get certificate PDF download URL',
  })
  @ApiParam({ name: 'id', description: 'Certificate ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Presigned PDF download URL',
  })
  async getCertificatePdf(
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
        `Error generating certificate PDF URL: ${error.message}`,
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
