import { SupportModule } from '@/features/support/support.module';
import { Module } from '@nestjs/common';
import { SupportAdminController } from './support-admin.controller';
import { SupportAdminService } from './support-admin.service';

@Module({
  imports: [SupportModule],
  controllers: [SupportAdminController],
  providers: [SupportAdminService],
  exports: [SupportAdminService],
})
export class SupportAdminModule {}
