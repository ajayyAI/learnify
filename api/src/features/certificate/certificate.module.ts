import { S3Module } from '@/features/s3/s3.module';
import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module } from '@nestjs/common';
import { NotificationModule } from '../notification/notification.module';
import { CertificateController } from './certificate.controller';
import { CertificateService } from './certificate.service';
import { CertificateRepository } from './repository/certificate.repository';
import { PdfService } from './services/pdf.service';

@Module({
  imports: [PrismaModule, NotificationModule, S3Module],
  controllers: [CertificateController],
  providers: [CertificateService, CertificateRepository, PdfService],
  exports: [CertificateService, PdfService],
})
export class CertificateModule {}
