import { Body, Controller, Ip, Post } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { AuthService } from "./auth.service";
import { RegisterDto } from "./dto/register.dto";

@ApiTags("Authentication")
@Controller({
  path: "auth",
  version: "1",
})
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("register")
  @ApiOperation({ summary: "Register a new user" })
  @ApiResponse({
    status: 201,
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
    status: 400,
    description: "Validation error or email already exists",
  })
  @ApiResponse({
    status: 429,
    description: "Too many registration attempts from this IP",
  })
  async register(@Body() dto: RegisterDto, @Ip() ip: string) {
    return await this.authService.register(dto, ip);
  }
}
