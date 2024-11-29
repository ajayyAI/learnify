import { Body, Controller, HttpCode, HttpStatus, Post } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  ApiLoginResponses,
  ApiVerifyEmailResponses,
} from "../../common/decorators/api-responses.decorator";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import { VerifyTokenDto } from "./dto/verify-token.dto";
import { ResendVerificationDto } from "./dto/resend-verification.dto";
import { RegisterService } from "./services/register.service";
import { VerifyEmailService } from "./services/verify-email.service";
import { ResendVerificationService } from "./services/resend-verification.service";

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
    return await this.resendVerificationService.resendVerificationEmail(dto.email);
  }

  @Post("login")
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto) {}
}
