import { Injectable, Logger } from "@nestjs/common";
import { UserService } from "src/modules/user/user.service";
import { PrismaService } from "src/modules/prisma/prisma.service";
import { LoginDto } from "../dto/login.dto";
import {
  EmailNotFound,
  InvalidCredentials,
  EmailNotVerified,
  InvalidLoginMethod,
} from "../exceptions/auth.exceptions";
import { verify } from "argon2";
import { JwtService } from "../jwt/jwt.service";
import { SessionService } from "./session.service";

@Injectable()
export class LoginService {
  private readonly logger = new Logger(LoginService.name);

  constructor(
    private readonly userService: UserService,
    private readonly prismaService: PrismaService,
    private readonly jwtService: JwtService,
    private readonly sessionService: SessionService,
  ) {}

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

      // Generate JWT tokens
      const tokens = await this.jwtService.generateTokens({
        sub: user.id,
        role: user.role,
        email: user.email,
        id: user.id,
      });

      // Create session and account records
      await Promise.all([
        this.sessionService.createSession(
          {
            userId: user.id,
            token: tokens.refreshToken,
            expires: new Date(Date.now() + tokens.expiresIn),
            userAgent: userAgent,
            ipAddress: ip,
          },
        ),
        this.updateLastLogin(user.id),
      ]);

      return this.createSuccessResponse(user, tokens);
    } catch (error) {
      this.logger.error('Login failed:', error);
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

    if (!user.password) {
      this.logger.warn(`Password login attempted for OAuth account: ${dto.email}`);
      throw new InvalidLoginMethod();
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
          emailVerified: true,
          image: true,
        },
      });
    } catch (error) {
      this.logger.error(`Failed to update last login for user ${userId}:`, error);
      throw error;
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
   * Create success response
   */
  private createSuccessResponse(
    user: {
      id: string;
      email: string;
      name?: string;
      role: string;
      lastLoginAt?: Date;
      image?: string;
    },
    tokens: { accessToken: string; refreshToken: string; expiresIn: number },
  ) {
    return {
      message: "Login successful",
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        lastLoginAt: user.lastLoginAt,
        image: user.image,
      },
      tokens
    };
  }

}
