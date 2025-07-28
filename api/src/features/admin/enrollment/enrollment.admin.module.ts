import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module } from '@nestjs/common';
import { EnrollmentAdminController } from './enrollment-admin.controller';
import { EnrollmentAdminService } from './enrollment.admin.service';
import { EnrollmentStatusRepository } from './repository/enrollment-status.repository';
import { EnrollmentRepository } from './repository/enrollment.repository';

@Module({
  imports: [PrismaModule],
  controllers: [EnrollmentAdminController],
  providers: [
    EnrollmentAdminService,
    EnrollmentRepository,
    EnrollmentStatusRepository,
  ],
  exports: [EnrollmentAdminService],
})
export class EnrollmentAdminModule {}
