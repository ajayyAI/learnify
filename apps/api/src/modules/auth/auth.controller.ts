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
  ApiVerifyEmailResponses,
  ApiLoginResponses,
} from "../../common/decorators/api-responses.decorator";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import { VerifyTokenDto } from "./dto/verify-token.dto";

@ApiTags("Authentication")
@Controller({
  path: "auth",
  version: "1",
})
export class AuthController {
  constructor(
  ) {}

  @Post("register")
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() dto: RegisterDto, @Ip() ip: string) {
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
  }
}
