import { Module } from "@nestjs/common";
import { EmailModule } from "../email/email.module";
import { TokenModule } from "../token/token.module";
import { UserModule } from "../user/user.module";
import { AuthController } from "./auth.controller";
import { RegisterService } from "./services/register.service";
import { ResendVerificationService } from "./services/resend-verification.service";
import { VerifyEmailService } from "./services/verify-email.service";
import { LoginService } from "./services/login.service";

@Module({
  imports: [TokenModule, UserModule, EmailModule],
  controllers: [AuthController],
  providers: [RegisterService, VerifyEmailService, ResendVerificationService, LoginService],
  exports: [],
})
export class AuthModule {}
