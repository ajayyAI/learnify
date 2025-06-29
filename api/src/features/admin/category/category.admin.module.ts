import { CategoryRepository } from '@/features/course-management/category/category.repository';
import { CategoryService } from '@/features/course-management/category/category.service';
import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module } from '@nestjs/common';
import { CategoryAdminController } from './category-admin.controller';

@Module({
  imports: [PrismaModule],
  controllers: [CategoryAdminController],
  providers: [CategoryService, CategoryRepository],
  exports: [CategoryService],
})
export class CategoryAdminModule {}
