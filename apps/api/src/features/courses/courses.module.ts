import { Module } from "@nestjs/common";
import { CategoriesModule } from "./categories/categories.module";
import { CourseManagementModule } from "./management/courses.module";

@Module({
  imports: [CategoriesModule, CourseManagementModule],
  exports: [CategoriesModule, CourseManagementModule],
})
export class CoursesModule {}
