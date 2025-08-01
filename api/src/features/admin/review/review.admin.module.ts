import { ReviewModule } from '@/features/review/review.module';
import { Module } from '@nestjs/common';
import { ReviewAdminController } from './review-admin.controller';
import { ReviewAdminService } from './review-admin.service';

@Module({
  imports: [ReviewModule],
  controllers: [ReviewAdminController],
  providers: [ReviewAdminService],
  exports: [ReviewAdminService],
})
export class ReviewAdminModule {}
