import { Module } from "@nestjs/common";
import { CategoryModule } from "./category/category.module";
import { ChapterModule } from "./chapter/chapter.module";
import { CourseModule } from "./course/course.module";
import { EnrollmentModule } from "./enrollment/enrollment.module";
import { LessonModule } from "./lesson/lesson.module";

@Module({
  imports: [
    CourseModule,
    CategoryModule,
    ChapterModule,
    LessonModule,
    EnrollmentModule,
  ],
  exports: [],
})
export class CourseManagementModule {}
