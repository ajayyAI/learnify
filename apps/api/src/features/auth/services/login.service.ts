import { Injectable } from "@nestjs/common";
import { verify } from "argon2";
import { UserService } from "src/features/user/user.service";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { LoginDto } from "../dto/login.dto";
import {
  EmailNotFound,
  EmailNotVerified,
  InvalidCredentials,
} from "../exceptions/auth.exceptions";
import { JwtService } from "../jwt/jwt.service";
import { BaseAuthService } from "./base-auth.service";

@Injectable()
export class LoginService extends BaseAuthService {
  constructor(
    private readonly userService: UserService,
    prismaService: PrismaService,
    jwtService: JwtService,
  ) {
    super(prismaService, jwtService);
  }

  /**
   * Main login flow for credentials
   */
  async login(dto: LoginDto, ip?: string, userAgent?: string) {
    this.logger.log(`Login attempt for email: ${dto.email}`);

    try {
      // Validate user exists and credentials
      const user = await this.validateUser(dto);

      // Check if email is verified
      if (!user.emailVerified) {
        this.logger.warn(`Login attempted with unverified email: ${dto.email}`);
        throw new EmailNotVerified();
      }

      const tokens = await this.createAuthSession(
        user,
        ip || "",
        userAgent || "",
        this.prismaService,
      );

      return this.createAuthResponse(user, tokens);
    } catch (error) {
      this.logger.error("Login failed:", error);
      throw error;
    }
  }

  /**
   * Validate user credentials
   */
  private async validateUser(dto: LoginDto) {
    const user = await this.userService.findByEmail(dto.email, true);

    if (!user) {
      this.logger.warn(`Login attempted with non-existent email: ${dto.email}`);
      throw new EmailNotFound();
    }

    const isPasswordValid = await this.verifyPassword(
      dto.password,
      user.password,
    );

    if (!isPasswordValid) {
      this.logger.warn(`Invalid password attempt for email: ${dto.email}`);
      throw new InvalidCredentials();
    }

    return user;
  }

  /**
   * Verify password using Argon2
   */
  private async verifyPassword(
    plainPassword: string,
    hashedPassword: string,
  ): Promise<boolean> {
    try {
      return await verify(hashedPassword, plainPassword);
    } catch (error) {
      this.logger.error("Error verifying password:", error);
      return false;
    }
  }
}
