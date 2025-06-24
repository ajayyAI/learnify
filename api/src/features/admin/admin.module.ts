import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module } from '@nestjs/common';
import { RouterModule } from '@nestjs/core';
import { CoursesModule } from './courses/courses-admin.module';

@Module({
  imports: [
    PrismaModule,
    CoursesModule,
    RouterModule.register([
      {
        path: 'admin',
        module: AdminModule,
        children: [{ path: 'courses', module: CoursesModule }],
      },
    ]),
  ],
})
export class AdminModule {}
