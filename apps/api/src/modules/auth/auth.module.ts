import { Module } from "@nestjs/common";
import { EmailModule } from "../email/email.module";
import { TokenModule } from "../token/token.module";
import { UserModule } from "../user/user.module";
import { AuthController } from "./auth.controller";
import { RegisterService } from "./services/register.service";
import { VerificationService } from "./services/verification.service";

@Module({
  imports: [TokenModule, UserModule, EmailModule],
  controllers: [AuthController],
  providers: [RegisterService, VerificationService],
  exports: [RegisterService],
})
export class AuthModule {}
