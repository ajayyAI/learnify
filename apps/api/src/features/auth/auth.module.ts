import { EmailModule } from "@/infrastructure/email/email.module";
import { PrismaModule } from "@/infrastructure/prisma/prisma.module";
import { Module } from "@nestjs/common";
import { AuthService } from "./auth.service";

@Module({
  imports: [PrismaModule, EmailModule],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}
