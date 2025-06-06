import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module } from '@nestjs/common';
import { EnrollmentController } from './enrollment.controller';
import { EnrollmentService } from './enrollment.service';
import { EnrollmentRepository, EnrollmentStatusRepository } from './repository';

/**
 * Module for handling course enrollments
 */
@Module({
  imports: [PrismaModule],
  controllers: [EnrollmentController],
  providers: [
    EnrollmentService,
    EnrollmentRepository,
    EnrollmentStatusRepository,
  ],
  exports: [EnrollmentService],
})
export class EnrollmentModule {}
