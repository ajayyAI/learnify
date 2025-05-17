import { Module } from "@nestjs/common";
import { CategoryModule } from "./category/category.module";
import { ChapterModule } from "./chapter/chapter.module";
import { CourseModule } from "./course/course.module";
import { DashboardModule } from "./dashboard/dashboard.module";
import { EnrollmentModule } from "./enrollment/enrollment.module";
import { LessonModule } from "./lesson/lesson.module";
import { WatchCourseModule } from "./watch-course/watch-course.module";

@Module({
  imports: [
    CourseModule,
    CategoryModule,
    ChapterModule,
    LessonModule,
    EnrollmentModule,
    DashboardModule,
    WatchCourseModule,
  ],
  exports: [],
})
export class CourseManagementModule {}
