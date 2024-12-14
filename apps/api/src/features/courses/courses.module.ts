import { Module } from "@nestjs/common";
import { CategoriesModule } from "./categories/categories.module";
import { ChaptersModule } from "./chapters/chapters.module";
import { CoursesModule as CourseManagementModule } from "./management/courses.module";
import { ModulesModule } from "./modules/modules.module";

@Module({
  imports: [
    CategoriesModule,
    ModulesModule,
    CourseManagementModule,
    ChaptersModule,
  ],
  exports: [
    CategoriesModule,
    ModulesModule,
    CourseManagementModule,
    ChaptersModule,
  ],
})
export class CoursesModule {}
