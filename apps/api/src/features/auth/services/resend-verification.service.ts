import { Injectable, Logger } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { TokenService } from "src/features/token/token.service";
import { UserService } from "src/features/user/user.service";
import { EmailService } from "src/infrastructure/email/email.service";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import {
  EmailAlreadyVerified,
  EmailNotFound,
  ResendVerificationEmailFailed,
} from "../exceptions/auth.exceptions";

@Injectable()
export class ResendVerificationService {
  private readonly logger = new Logger(ResendVerificationService.name);

  constructor(
    private readonly tokenService: TokenService,
    private readonly emailService: EmailService,
    private readonly userService: UserService,
    private readonly prismaService: PrismaService,
  ) {}

  /**
   * Resend verification email flow
   */
  async resendVerificationEmail(email: string) {
    this.logger.log(`Starting verification email resend process for: ${email}`);

    try {
      return await this.prismaService.transaction(async (prisma) => {
        const user = await this.validateUser(email);
        await this.cleanupExistingTokens(email, prisma);
        await this.createAndSendNewToken(user, prisma);

        return this.createSuccessResponse(email);
      });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Validate user status
   */
  private async validateUser(email: string) {
    const user = await this.userService.findByEmail(email);

    if (!user) {
      this.logger.warn(`Resend attempted for non-existent email: ${email}`);
      throw new EmailNotFound();
    }

    if (user.emailVerified) {
      this.logger.warn(`Resend attempted for verified email: ${email}`);
      throw new EmailAlreadyVerified();
    }

    return user;
  }

  /**
   * Clean up any existing verification tokens
   */
  private async cleanupExistingTokens(
    email: string,
    prisma: Prisma.TransactionClient,
  ) {
    try {
      await prisma.verificationToken.deleteMany({
        where: { email },
      });
      this.logger.log(`Cleaned up existing tokens for: ${email}`);
    } catch (error) {
      this.logger.warn(
        `Failed to cleanup existing tokens for: ${email}`,
        error,
      );
      // Continue execution - non-critical error
    }
  }

  /**
   * Create and send new verification token
   */
  private async createAndSendNewToken(
    user: { email: string; name: string },
    prisma: Prisma.TransactionClient,
  ) {
    const { token, expires } = this.tokenService.generateSecureToken(
      { durationMs: 3600 * 1000 }, // 1 hour
    );

    await this.tokenService.storeVerificationToken(
      {
        token,
        email: user.email,
        expires,
      },
      prisma,
    );

    const emailResult = await this.emailService.sendVerificationEmail(
      user.email,
      token,
      user.name,
    );

    if (!emailResult.success) {
      this.logger.error(`Failed to send verification email to: ${user.email}`);
      throw new ResendVerificationEmailFailed();
    }

    this.logger.log(
      `Successfully sent new verification email to: ${user.email}`,
    );
  }

  /**
   * Create success response
   */
  private createSuccessResponse(email: string) {
    return {
      message: "New verification email has been sent. Please check your inbox.",
      email,
    };
  }
}
