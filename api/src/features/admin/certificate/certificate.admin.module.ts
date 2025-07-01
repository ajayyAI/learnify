import { CertificateService } from '@/features/course-management/certificate/certificate.service';
import { CertificateRepository } from '@/features/course-management/certificate/repository/certificate.repository';
import { PdfService } from '@/features/course-management/certificate/services/pdf.service';
import { R2Module } from '@/features/r2/r2.module';
import { EmailModule } from '@/infrastructure/email/email.module';
import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module } from '@nestjs/common';
import { CertificateAdminController } from './certificate-admin.controller';

@Module({
  imports: [PrismaModule, EmailModule, R2Module],
  controllers: [CertificateAdminController],
  providers: [CertificateService, CertificateRepository, PdfService],
  exports: [CertificateService, PdfService],
})
export class CertificateAdminModule {}
