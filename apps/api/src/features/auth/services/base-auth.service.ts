import { Injectable, Logger } from "@nestjs/common";
import { AuthProvider } from "@prisma/client";
import { Prisma } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { TUser } from "src/shared/types/user.types";
import { hashValue } from "src/shared/utils/hash";
import { JwtService } from "../jwt/jwt.service";

@Injectable()
export class BaseAuthService {
  protected readonly logger = new Logger(BaseAuthService.name);

  constructor(
    protected readonly prismaService: PrismaService,
    protected readonly jwtService: JwtService,
  ) {}

  /**
   * Create authentication session
   */
  protected async createAuthSession(
    user: TUser,
    ip: string,
    userAgent: string,
    tx: Prisma.TransactionClient,
  ) {
    // Generate JWT tokens
    const tokens = await this.jwtService.generateTokens({
      sub: user.id,
      role: user.role,
      email: user.email,
      id: user.id,
    });

    // Create session
    await tx.session.create({
      data: {
        userId: user.id,
        token: hashValue(tokens.refreshToken),
        expires: new Date(Date.now() + tokens.expiresIn),
        userAgent: userAgent,
        ipAddress: ip,
      },
    });

    // Update last login
    await tx.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    return tokens;
  }

  /**
   * Link provider account to user
   */
  protected async linkProviderAccount(
    userId: string,
    provider: AuthProvider,
    providerAccountId: string,
    tx: Prisma.TransactionClient,
  ) {
    return await tx.account.create({
      data: {
        userId,
        provider,
        providerAccountId,
      },
    });
  }

  /**
   * Create success response
   */
  protected createAuthResponse(
    user: TUser,
    tokens: { accessToken: string; refreshToken: string; expiresIn: number },
    message = "Login successful",
  ) {
    return {
      message,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        image: user.image,
        lastLoginAt: user.lastLoginAt,
      },
      tokens,
    };
  }
}
