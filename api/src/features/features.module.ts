import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AdminModule } from './admin/admin.module';
import { AssetModule } from './assets/asset.module';
import { AuthModule } from './auth/auth.module';
import { CourseManagementModule } from './course-management/course-management.module';
import { InstructorModule } from './course-management/instructor/instructor.module';
import { HealthModule } from './health/health.module';
import { MuxModule } from './mux/mux.module';
import { NotificationModule } from './notification/notification.module';
import { PaymentModule } from './payment/payment.module';
import { R2Module } from './r2/r2.module';
import { SupportModule } from './support/support.module';
import { UserModule } from './user/user.module';
import { WebhookEventModule } from './webhook-event/webhook-event.module';

const FEATURE_MODULES = [
  HealthModule,
  AuthModule,
  UserModule,
  CourseManagementModule,
  AssetModule,
  R2Module,
  MuxModule,
  PaymentModule,
  InstructorModule,
  NotificationModule,
  WebhookEventModule,
  SupportModule,
  AdminModule,
];

@Module({
  imports: [ScheduleModule.forRoot(), ...FEATURE_MODULES],
  exports: [...FEATURE_MODULES],
})
export class FeaturesModule {}
