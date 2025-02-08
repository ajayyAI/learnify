import { Module } from "@nestjs/common";
import { CategoriesModule } from "./categories/categories.module";
import { ContentsModule } from "./contents/contents.module";
import { CoursesModule as CourseManagementModule } from "./management/courses.module";
import { SectionModule } from "./sections/section.module";
@Module({
  imports: [
    CategoriesModule,
    ContentsModule,
    CourseManagementModule,
    SectionModule,
  ],
  exports: [
    CategoriesModule,
    ContentsModule,
    CourseManagementModule,
    SectionModule,
  ],
})
export class CoursesModule {}
