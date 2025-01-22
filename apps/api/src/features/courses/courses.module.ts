import { Module } from "@nestjs/common";
import { CategoriesModule } from "./categories/categories.module";
import { ChaptersModule } from "./chapters/chapters.module";
import { CoursesModule as CourseManagementModule } from "./management/courses.module";
import { SectionModule } from "./sections/section.module";

@Module({
  imports: [
    CategoriesModule,
    SectionModule,
    CourseManagementModule,
    ChaptersModule,
  ],
  exports: [
    CategoriesModule,
    SectionModule,
    CourseManagementModule,
    ChaptersModule,
  ],
})
export class CoursesModule {}
