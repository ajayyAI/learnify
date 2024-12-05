import { Module } from "@nestjs/common";
import { CourseCategoryController } from "./course-category.controller";
import { CourseCategoryService } from "./course-category.service";
import { PrismaService } from "../prisma/prisma.service";

@Module({
  controllers: [CourseCategoryController],
  providers: [CourseCategoryService, PrismaService],
  exports: [CourseCategoryService],
})
export class CourseCategoryModule {}
