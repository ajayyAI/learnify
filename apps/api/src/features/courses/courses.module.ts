import { Module } from "@nestjs/common";
import { CategoriesModule } from "./categories/categories.module";
import { ChaptersModule } from "./chapters/chapters.module";
import { CoursesModule as CourseManagementModule } from "./management/courses.module";
import { CourseModulesModule } from "./modules/course-modules.module";

@Module({
  imports: [
    CategoriesModule,
    CourseModulesModule,
    CourseManagementModule,
    ChaptersModule,
  ],
  exports: [
    CategoriesModule,
    CourseModulesModule,
    CourseManagementModule,
    ChaptersModule,
  ],
})
export class CoursesModule {}
