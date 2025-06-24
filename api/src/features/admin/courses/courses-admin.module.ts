import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module } from '@nestjs/common';
import { CoursesController } from './courses-admin.controller';
import { CoursesService } from './courses-admin.service';

@Module({
  imports: [PrismaModule],
  providers: [CoursesService],
  controllers: [CoursesController],
})
export class CoursesModule {}
