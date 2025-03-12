import { Module } from "@nestjs/common";
import { CategoryModule } from "./category/category.module";
import { ChapterModule } from "./chapter/chapter.module";
import { CourseModule } from "./course/course.module";

@Module({
  imports: [CourseModule, CategoryModule, ChapterModule],
  exports: [],
})
export class CourseManagementModule {}
