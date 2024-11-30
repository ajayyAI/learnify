import { Injectable, Logger } from "@nestjs/common";
import { UserService } from "src/modules/user/user.service";
import { PrismaService } from "src/modules/prisma/prisma.service";
import { JwtService } from "../jwt/jwt.service";
import { SessionService } from "./session.service";
import { AuthProvider } from "@prisma/client";
import { UserRole } from "src/modules/user/user.types";

@Injectable()
export class OAuthService {
  private readonly logger = new Logger(OAuthService.name);

  constructor(
    private readonly userService: UserService,
    private readonly prismaService: PrismaService,
    private readonly jwtService: JwtService,
    private readonly sessionService: SessionService,
  ) {}

  /**
   * Main OAuth login/signup flow
   */
  async oauthLogin(
    provider: AuthProvider,
    profile: {
      email: string;
      name?: string;
      image?: string;
      providerAccountId: string;
    },
    ip: string,
    userAgent: string,
  ) {
    try {
      // Find or create user
      let user = await this.userService.findByEmail(profile.email);

      if (!user) {
        // Create new user for OAuth
        user = await this.prismaService.user.create({
          data: {
            email: profile.email,
            name: profile.name,
            image: profile.image,
            emailVerified: new Date(), // OAuth emails are pre-verified
            role: UserRole.STUDENT,
          },
        });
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
        this.sessionService.createOrUpdateAccount(
          user.id,
          provider,
          profile.providerAccountId,
        ),
        this.updateLastLogin(user.id),
      ]);

      return this.createSuccessResponse(user, tokens);
    } catch (error) {
      this.logger.error('OAuth login failed:', error);
      throw error;
    }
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
