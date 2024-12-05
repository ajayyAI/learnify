import { Module } from "@nestjs/common";
import { PassportModule } from "@nestjs/passport";
import { EmailModule } from "../../infrastructure/email/email.module";
import { TokenModule } from "../token/token.module";
import { UserModule } from "../user/user.module";
import { AuthController } from "./auth.controller";
import { JwtModule } from "./jwt/jwt.module";
import { LoginService } from "./services/login.service";
import { OAuthService } from "./services/oauth.service";
import { PasswordResetService } from "./services/password-reset.service";
import { RefreshTokenService } from "./services/refresh-token.service";
import { RegisterService } from "./services/register.service";
import { ResendVerificationService } from "./services/resend-verification.service";
import { SessionService } from "./services/session.service";
import { VerifyEmailService } from "./services/verify-email.service";
import { GoogleStrategy } from "./strategies/google.strategy";
import { JwtRefreshStrategy } from "./strategies/jwt-refresh.strategy";
import { JwtStrategy } from "./strategies/jwt-strategy";

@Module({
  imports: [
    TokenModule,
    UserModule,
    EmailModule,
    JwtModule,
    PassportModule.register({ session: false }),
  ],
  controllers: [AuthController],
  providers: [
    RegisterService,
    VerifyEmailService,
    ResendVerificationService,
    LoginService,
    RefreshTokenService,
    OAuthService,
    SessionService,
    PasswordResetService,
    GoogleStrategy,
    JwtStrategy,
    JwtRefreshStrategy,
  ],
  exports: [],
})
export class AuthModule {}
