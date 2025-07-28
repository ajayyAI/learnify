import { R2Module } from '@/features/r2/r2.module';
import { EmailModule } from '@/infrastructure/email/email.module';
import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module } from '@nestjs/common';
import { CertificateController } from './certificate.controller';
import { CertificateService } from './certificate.service';
import { CertificateRepository } from './repository/certificate.repository';
import { PdfService } from './services/pdf.service';

@Module({
  imports: [PrismaModule, EmailModule, R2Module],
  controllers: [CertificateController],
  providers: [CertificateService, CertificateRepository, PdfService],
  exports: [CertificateService, PdfService],
})
export class CertificateModule {}
