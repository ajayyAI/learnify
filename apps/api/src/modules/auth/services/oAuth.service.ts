import { Injectable, Logger } from "@nestjs/common";
import { UserService } from "src/modules/user/user.service";
import { PrismaService } from "src/modules/prisma/prisma.service";
import { JwtService } from "../jwt/jwt.service";
import { AuthProvider } from "@prisma/client";
import { UserRole } from "src/modules/user/user.types";
import { BaseAuthService } from "./base-auth.service";

@Injectable()
export class OAuthService extends BaseAuthService {

  constructor(
    private readonly userService: UserService,
    prismaService: PrismaService,
    jwtService: JwtService,
  ) {
    super(prismaService, jwtService);
  }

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
      // Start a transaction to ensure data consistency
      return await this.prismaService.$transaction(async (tx) => {
        // Find user by email
        let user = await this.userService.findByEmail(profile.email);

        if (user) {
          // Check if this provider is already linked
          const existingAccount = await tx.account.findFirst({
            where: {
              userId: user.id,
              provider: provider,
            },
          });

          if (!existingAccount) {
            // Link new provider to existing account
            await this.linkProviderAccount(
              user.id,
              provider,
              profile.providerAccountId,
              tx
            );

            if (!user.emailVerified) {
              user = await tx.user.update({
                where: { id: user.id },
                data: {
                  emailVerified: new Date(),
                  image: profile.image,
                },
                select: {
                  id: true,
                  email: true,
                  name: true,
                  image: true,
                  emailVerified: true,
                  role: true,
                  createdAt: true,
                },
              });
            }
          }
        } else {
          // Create new user for OAuth
          user = await tx.user.create({
            data: {
              email: profile.email,
              name: profile.name,
              image: profile.image,
              emailVerified: new Date(), // OAuth emails are pre-verified
              role: UserRole.STUDENT,
              accounts: {
                create: {
                  provider: provider,
                  providerAccountId: profile.providerAccountId,
                },
              },
            },
            select: {
              id: true,
              email: true,
              name: true,
              image: true,
              emailVerified: true,
              role: true,
              createdAt: true,
            },
          });
        }

        const tokens = await this.createAuthSession(user, ip, userAgent, tx);
        return this.createAuthResponse(user, tokens);
      });
    } catch (error) {
      this.logger.error('OAuth login failed:', error);
      throw error;
    }
  }

  /**
   * Create success response
   */
  createAuthResponse(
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
