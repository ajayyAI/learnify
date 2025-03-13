import { Module } from "@nestjs/common";
import { CategoryModule } from "./category/category.module";
import { ChapterModule } from "./chapter/chapter.module";
import { CourseModule } from "./course/course.module";
import { LessonModule } from "./lesson/lesson.module";

@Module({
  imports: [CourseModule, CategoryModule, ChapterModule, LessonModule],
  exports: [],
})
export class CourseManagementModule {}
