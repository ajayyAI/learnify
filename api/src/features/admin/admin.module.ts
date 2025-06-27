import { Module } from '@nestjs/common';
import { CoursesModule } from './courses/courses-admin.module';
import { InstructorsModule } from './instructors/instructors.module';

@Module({
  imports: [CoursesModule, InstructorsModule],
  exports: [CoursesModule],
})
export class AdminModule {}
