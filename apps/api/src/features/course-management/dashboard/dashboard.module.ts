import { EmailModule } from "@/infrastructure/email/email.module";
import { PrismaModule } from "@/infrastructure/prisma/prisma.module";
import { Module } from "@nestjs/common";
import { CourseModule } from "../course/course.module";
import { DashboardController } from "./dashboard.controller";
import { DashboardService } from "./dashboard.service";

@Module({
  imports: [PrismaModule, EmailModule, CourseModule],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
