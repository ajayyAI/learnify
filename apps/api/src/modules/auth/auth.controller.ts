import { Body, Controller, Get, HttpCode, HttpStatus, Ip, Post, Req, UseGuards } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import { ResendVerificationDto } from "./dto/resend-verification.dto";
import { VerifyTokenDto } from "./dto/verify-token.dto";
import { LoginService } from "./services/login.service";
import { RegisterService } from "./services/register.service";
import { ResendVerificationService } from "./services/resend-verification.service";
import { VerifyEmailService } from "./services/verify-email.service";
import { RefreshTokenService } from "./services/refresh-token.service";
import { RefreshTokenDto } from "./dto/refresh-token.dto";
import { GoogleOauthGuard } from "./guards/google-oauth.guard";
import type { Request } from "express";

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
  ) {}

  @Post("register")
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() dto: RegisterDto) {
    return await this.registerService.register(dto);
  }

  @Post("verify-email")
  @HttpCode(HttpStatus.OK)
  async verifyEmail(@Body() dto: VerifyTokenDto) {
    return await this.verifyEmailService.verifyEmailToken(dto.token);
  }

  @Post("resend-verification-token")
  @HttpCode(HttpStatus.OK)
  async resendVerification(@Body() dto: ResendVerificationDto) {
    return await this.resendVerificationService.resendVerificationEmail(
      dto.email,
    );
  }

  @Post("login")
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto, @Ip() ip: string, @Req() req: Request) {
    const userAgent = req.headers["user-agent"];
    return await this.loginService.login(dto, ip, userAgent);
  }

  @Post("refresh")
  @HttpCode(HttpStatus.OK)
  async refreshTokens(@Body() refreshTokenDto: RefreshTokenDto) {
    return await this.refreshTokenService.refresh(refreshTokenDto);
  }

  @Get('google')
  @UseGuards(GoogleOauthGuard)
  async googleAuth() {
    // Guard will handle the authentication
  }

  @Get('google/callback')
  @UseGuards(GoogleOauthGuard)
  async googleAuthCallback(@Req() req: Request) {
   return req.user;
  }
}
