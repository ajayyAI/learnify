import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Ip,
  Post,
} from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { RegisterDto } from "./dto/register.dto";
import { VerifyTokenDto } from "./dto/verify-token.dto";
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
  ) {}

  @Post("register")
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Register a new user",
    description: "Creates a new user account and sends a verification email.",
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "User successfully registered",
    schema: {
      type: "object",
      properties: {
        success: {
          type: "string",
          example:
            "Registration successful. Please check your email for verification.",
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: "IP validation failed or account limit reached",
    schema: {
      type: "object",
      properties: {
        message: {
          type: "string",
          example: "Account limit reached for this IP",
        },
        error: {
          type: "string",
          example: "Unauthorized",
        },
        statusCode: {
          type: "number",
          example: 401,
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: "Email already exists",
    schema: {
      type: "object",
      properties: {
        message: {
          type: "string",
          example: "Email already exists",
        },
        error: {
          type: "string",
          example: "Conflict",
        },
        statusCode: {
          type: "number",
          example: 409,
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: "Failed to send verification email",
    schema: {
      type: "object",
      properties: {
        message: {
          type: "string",
          example: "Failed to send verification email",
        },
        error: {
          type: "string",
          example: "Internal Server Error",
        },
        statusCode: {
          type: "number",
          example: 500,
        },
      },
    },
  })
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
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Email successfully verified",
    schema: {
      type: "object",
      properties: {
        success: {
          type: "boolean",
          example: true,
        },
        message: {
          type: "string",
          example: "Email verified successfully",
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid token, already verified, or expired token",
    schema: {
      type: "object",
      properties: {
        message: {
          type: "string",
          example: "Invalid verification token",
        },
        error: {
          type: "string",
          example: "Bad Request",
        },
        statusCode: {
          type: "number",
          example: 400,
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Email not found",
    schema: {
      type: "object",
      properties: {
        message: {
          type: "string",
          example: "Email address not found",
        },
        error: {
          type: "string",
          example: "Not Found",
        },
        statusCode: {
          type: "number",
          example: 404,
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: "Failed to send new verification email",
    schema: {
      type: "object",
      properties: {
        message: {
          type: "string",
          example:
            "Failed to send new verification email. Please try again later.",
        },
        error: {
          type: "string",
          example: "Internal Server Error",
        },
        statusCode: {
          type: "number",
          example: 500,
        },
      },
    },
  })
  async verifyEmail(@Body() dto: VerifyTokenDto) {
    return await this.verificationService.verifyEmail(dto.token);
  }
}
