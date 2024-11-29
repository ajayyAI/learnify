import { Injectable, Logger } from "@nestjs/common";
import { UserService } from "src/modules/user/user.service";
import { PrismaService } from "src/modules/prisma/prisma.service";
import { LoginDto } from "../dto/login.dto";
import {
  EmailNotFound,
  InvalidCredentials,
  EmailNotVerified,
} from "../exceptions/auth.exceptions";
import { verify } from "argon2";
import { JwtService } from "../jwt/jwt.service";

@Injectable()
export class LoginService {
  private readonly logger = new Logger(LoginService.name);

  constructor(
    private readonly userService: UserService,
    private readonly prismaService: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Main login flow
   */
  async login(dto: LoginDto) {
    this.logger.log(`Login attempt for email: ${dto.email}`);

    try {
      // Validate user exists and credentials
      const user = await this.validateUser(dto);

      // Check if email is verified
      if (!user.emailVerified) {
        this.logger.warn(`Login attempted with unverified email: ${dto.email}`);
        throw new EmailNotVerified();
      }

      // Update last login timestamp
      const updatedUser = await this.updateLastLogin(user.id);

      // Generate session token
      const tokens = await this.generateSessionToken(updatedUser);

      return this.createSuccessResponse(updatedUser, tokens);
    } catch (error) {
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
   * Update user's last login timestamp
   */
  private async updateLastLogin(userId: string) {
    try {
      return await this.prismaService.user.update({
        where: { id: userId },
        data: { lastLoginAt: new Date() },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          lastLoginAt: true,
        },
      });
    } catch (error) {
      this.logger.error(`Failed to update last login for user ${userId}:`, error);
      // Continue with login flow even if update fails
      return await this.prismaService.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          lastLoginAt: true,
        },
      });
    }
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

  /**
   * Generate session token
   */
  private async generateSessionToken(user: { id: string; role: string; email?: string }) {
    return this.jwtService.generateTokens({
      sub: user.id,
      role: user.role,
      email: user.email,
    });
  }

  /**
   * Create success response
   */
  private createSuccessResponse(
    user: {
      id: string;
      email: string;
      name?: string;
      role: string;
      lastLoginAt?: Date;
    },
    tokens: { accessToken: string; refreshToken: string; expiresIn: number },
  ) {
    return {
      message: "Login successful",
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      lastLoginAt: user.lastLoginAt,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: tokens.expiresIn,
    };
  }
}
