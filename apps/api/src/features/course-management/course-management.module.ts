import { Module } from "@nestjs/common";
import { CategoryModule } from "./category/category.module";
import { CourseModule } from "./course/course.module";

@Module({
  imports: [CourseModule, CategoryModule],
  exports: [],
})
export class CourseManagementModule {}
