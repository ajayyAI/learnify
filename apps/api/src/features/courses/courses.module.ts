import { Module } from "@nestjs/common";
import { CategoriesModule } from "./categories/categories.module";
import { CourseManagementModule } from "./management/courses.module";
import { CourseModulesModule } from "./modules/course-modules.module";

@Module({
  imports: [CategoriesModule, CourseModulesModule, CourseManagementModule],
  exports: [CategoriesModule, CourseModulesModule, CourseManagementModule],
})
export class CoursesModule {}
