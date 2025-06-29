import { AdminOnly } from '@/core/decorators';
import { CertificateService } from '@/features/course-management/certificate/certificate.service';
import { CertificateData } from '@/features/course-management/certificate/interfaces/certificate.interface';
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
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
import { ZodValidationPipe } from 'nestjs-zod';
import {
  GenerateCertificateDto,
  GenerateCertificateSchema,
  RevokeCertificateDto,
  RevokeCertificateSchema,
} from './dto/certificate.dto';

@ApiTags('Admin - Certificates')
@AdminOnly()
@Controller({ path: 'admin/certificates', version: '1' })
export class CertificateAdminController {
  constructor(private readonly certificateService: CertificateService) {}

  /**
   * Generate certificate for a completed course enrollment (Admin only)
   */
  @Post('/generate')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary:
      'Generate certificate for a completed course enrollment (Admin only)',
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
   * Revoke certificate (Admin only)
   */
  @Patch('/:id/revoke')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke certificate (Admin only)' })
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
}
