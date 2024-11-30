import { Module } from "@nestjs/common";
import { EmailModule } from "../email/email.module";
import { TokenModule } from "../token/token.module";
import { UserModule } from "../user/user.module";
import { AuthController } from "./auth.controller";
import { RegisterService } from "./services/register.service";
import { ResendVerificationService } from "./services/resend-verification.service";
import { VerifyEmailService } from "./services/verify-email.service";
import { LoginService } from "./services/login.service";
import { JwtModule } from "./jwt/jwt.module";
import { RefreshTokenService } from "./services/refresh-token.service";
import { SessionService } from "./services/session.service";
import { PassportModule } from "@nestjs/passport";
import { GoogleStrategy } from "./strategies/google.strategy";
import { OAuthService } from "./services/oAuth.service";
import { JwtStrategy } from "./strategies/jwt-strategy";
import { JwtRefreshStrategy } from "./strategies/jwt-refresh.strategy";
import { PasswordResetService } from "./services/password-reset.service";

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
    JwtRefreshStrategy
  ],
  exports: [],
})
export class AuthModule {}
