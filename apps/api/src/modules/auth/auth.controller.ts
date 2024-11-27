import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Ip,
  Post,
} from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  ApiRegisterResponses,
  ApiVerifyEmailResponses,
  ApiLoginResponses,
} from "../../common/decorators/api-responses.decorator";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import { VerifyTokenDto } from "./dto/verify-token.dto";
import { LoginService } from "./services/login.service";
import { RegisterService } from "./services/register.service";
import { VerificationService } from "./services/verification.service";

@ApiTags("Authentication")
@Controller({
  path: "auth",
  version: "1",
})
export class AuthController {
  constructor(
    private readonly registerService: RegisterService,
    private readonly verificationService: VerificationService,
    private readonly loginService: LoginService,
  ) {}

  @Post("register")
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Register a new user",
    description: "Creates a new user account and sends a verification email.",
  })
  @ApiRegisterResponses()
  async register(@Body() dto: RegisterDto, @Ip() ip: string) {
    return await this.registerService.register(dto, ip);
  }

  @Post("verify-email")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Verify email address",
    description:
      "Verifies user's email address using the token sent via email during registration.",
  })
  @ApiVerifyEmailResponses()
  async verifyEmail(@Body() dto: VerifyTokenDto) {
    return await this.verificationService.verifyEmail(dto.token);
  }

  @Post("login")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Login user",
    description: `Authenticates user credentials and handles two-factor authentication flow.
      Flow:
      1. Initial request: Send email and password
      2. If 2FA is enabled: System sends code to email and returns status
      3. Second request: Send email, password, and twoFactorCode
    `,
  })
  @ApiLoginResponses()
  async login(@Body() dto: LoginDto) {
    return await this.loginService.login(dto);
  }
}
