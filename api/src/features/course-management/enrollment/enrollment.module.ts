import { CoreModule } from '@/core/core.module';
import { EnrollmentRepository } from '@/features/admin/enrollment/repository/enrollment.repository';
import { PaymentModule } from '@/features/payment/payment.module';
import { EmailModule } from '@/infrastructure/email/email.module';
import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module } from '@nestjs/common';
import { EnrollmentController } from './enrollment.controller';
import { EnrollmentService } from './enrollment.service';

/**
 * Module for handling course enrollments
 */
@Module({
  imports: [PrismaModule, PaymentModule, EmailModule, CoreModule],
  controllers: [EnrollmentController],
  providers: [EnrollmentService, EnrollmentRepository],
  exports: [EnrollmentService],
})
export class EnrollmentModule {}
