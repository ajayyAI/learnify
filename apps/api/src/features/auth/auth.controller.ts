import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Ip,
  Post,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ApiTags } from "@nestjs/swagger";
import type { Request, Response } from "express";
import { Public } from "../../core/decorators/public.decorator";
import { LoginDto } from "./dto/login.dto";
import { PasswordResetDto } from "./dto/password-reset.dto";
import { RegisterDto } from "./dto/register.dto";
import { VerificationDto } from "./dto/resend-verification.dto";
import { VerifyTokenDto } from "./dto/verify-token.dto";
import { GoogleOauthGuard } from "./guards/google-oauth.guard";
import { JwtRefreshAuthGuard } from "./guards/jwt-refresh.auth.guard";
import { LoginService } from "./services/login.service";
import { PasswordResetService } from "./services/password-reset.service";
import { RefreshTokenService } from "./services/refresh-token.service";
import { RegisterService } from "./services/register.service";
import { ResendVerificationService } from "./services/resend-verification.service";
import { SessionService } from "./services/session.service";
import { VerifyEmailService } from "./services/verify-email.service";

type GoogleOauthCallbackUser = {
  user: {
    id: string;
    email: string;
    name?: string;
    role: string;
    lastLoginAt?: Date;
    image?: string;
  };
  tokens: {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
  };
};

@ApiTags("Authentication")
@Controller({
  path: "auth",
  version: "1",
})
export class AuthController {
  constructor(
    private readonly registerService: RegisterService,
    private readonly verifyEmailService: VerifyEmailService,
    private readonly resendVerificationService: ResendVerificationService,
    private readonly loginService: LoginService,
    private readonly refreshTokenService: RefreshTokenService,
    private readonly passwordResetService: PasswordResetService,
    private readonly sessionService: SessionService,
    private readonly configService: ConfigService,
  ) {}

  @Public()
  @Post("register")
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() dto: RegisterDto) {
    return await this.registerService.register(dto);
  }

  @Public()
  @Post("verify-email")
  @HttpCode(HttpStatus.OK)
  async verifyEmail(@Body() dto: VerifyTokenDto) {
    return await this.verifyEmailService.verifyEmailToken(dto.token);
  }

  @Public()
  @Post("resend-verification-token")
  @HttpCode(HttpStatus.OK)
  async resendVerification(@Body() dto: VerificationDto) {
    return await this.resendVerificationService.resendVerificationEmail(
      dto.email,
    );
  }

  @Public()
  @Post("login")
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto, @Ip() ip: string, @Req() req: Request) {
    const userAgent = req.headers["user-agent"];
    return await this.loginService.login(dto, ip, userAgent);
  }

  @Public()
  @Post("refresh")
  @UseGuards(JwtRefreshAuthGuard)
  @HttpCode(HttpStatus.OK)
  async refreshTokens(@Req() req: Request) {
    // biome-ignore lint/complexity/useLiteralKeys: <explanation>
    const refreshToken = req.user["refreshToken"];
    return await this.refreshTokenService.refresh(refreshToken);
  }

  @Public()
  @Post("logout")
  @UseGuards(JwtRefreshAuthGuard)
  @HttpCode(HttpStatus.OK)
  async logout(@Req() req: Request) {
    // biome-ignore lint/complexity/useLiteralKeys: <explanation>
    const refreshToken = req.user["refreshToken"];
    await this.sessionService.deleteSession(refreshToken);
    return {
      message: "Logged out successfully",
    };
  }

  @Public()
  @Get("google")
  @UseGuards(GoogleOauthGuard)
  async googleAuth() {
    // Guard will handle the authentication
  }

  @Public()
  @Get("google/callback")
  @UseGuards(GoogleOauthGuard)
  googleAuthCallback(@Req() req: Request, @Res() res: Response) {
    const user = req.user as GoogleOauthCallbackUser;

    // Redirect to frontend with tokens
    const redirectUrl = new URL(
      `${this.configService.get<string>("FRONTEND_URL")}/api/auth/google/callback`,
    );
    redirectUrl.searchParams.set("tokens", JSON.stringify(user.tokens));
    redirectUrl.searchParams.set("user", JSON.stringify(user.user));

    return res.redirect(redirectUrl.toString());
  }

  @Public()
  @Post("password/reset/initiate")
  @HttpCode(HttpStatus.OK)
  async initiateReset(@Body() dto: VerificationDto) {
    return await this.passwordResetService.initiateReset(dto.email);
  }

  @Public()
  @Post("password/reset/complete")
  @HttpCode(HttpStatus.OK)
  async resetPassword(@Body() dto: PasswordResetDto) {
    return await this.passwordResetService.resetPassword(
      dto.token,
      dto.newPassword,
    );
  }
}
