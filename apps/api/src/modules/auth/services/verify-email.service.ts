import { Injectable, Logger } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "src/modules/prisma/prisma.service";
import { TokenService } from "src/modules/token/token.service";
import {
  EmailVerificationFailed,
  InvalidVerificationToken,
  UserAlreadyVerified,
  VerificationTokenExpired,
} from "../exceptions/auth.exceptions";
import { UserService } from "src/modules/user/user.service";

@Injectable()
export class VerifyEmailService {
  private readonly logger = new Logger(VerifyEmailService.name);

  constructor(
    private readonly tokenService: TokenService,
    private readonly prismaService: PrismaService,
    private readonly userService: UserService
  ) {}

  /**
   * Main verification flow
   */
  async verifyEmailToken(token: string) {
    this.logger.log(`Starting email verification process for token: ${token}`);

    try {
      return await this.prismaService.transaction(async (prisma) => {
        const verificationToken = await this.validateToken(token);
        
        await this.validateUserVerification(verificationToken.email);

        await this.updateUserEmailVerification(verificationToken.email, prisma);
        await this.cleanupToken(token);

        return this.createSuccessResponse(verificationToken.email);
      });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Validate the verification token
   */
  private async validateToken(token: string) {
    const verificationToken =
      await this.tokenService.findVerificationTokenByToken(token);

    if (!verificationToken) {
      this.logger.warn(`Invalid or expired token: ${token}`);
      throw new InvalidVerificationToken();
    }

    if (verificationToken.expires < new Date()) {
      this.logger.warn(`Token expired: ${token}`);
      await this.cleanupToken(token);
      throw new VerificationTokenExpired();
    }

    return verificationToken;
  }

  /**
   * Validate user's email verification status
   */
  private async validateUserVerification(email: string) {
    const user = await this.userService.findByEmail(email);

    if (user && user.emailVerified) {
      throw new UserAlreadyVerified();
    }
  }

  /**
   * Update user's email verification status
   */
  private async updateUserEmailVerification(
    email: string,
    prisma: Prisma.TransactionClient,
  ) {
    try {
      await prisma.user.update({
        where: { email },
        data: { emailVerified: new Date() },
      });

      this.logger.log(`Successfully verified email for user: ${email}`);
    } catch (error) {
      this.logger.error(
        `Failed to update email verification status: ${email}`,
        error,
      );
      throw new EmailVerificationFailed();
    }
  }

  /**
   * Clean up the verification token
   */
  private async cleanupToken(token: string): Promise<void> {
    try {
      await this.tokenService.deleteVerificationToken(token);
      this.logger.log(`Successfully cleaned up token: ${token}`);
    } catch (error) {
      // Log but don't throw - cleanup failure shouldn't affect verification
      this.logger.warn(`Failed to clean up token: ${token}`, error);
    }
  }

  /**
   * Create success response
   */
  private createSuccessResponse(email: string) {
    return {
      message: "Email verification successful.",
      email,
    };
  }
}
