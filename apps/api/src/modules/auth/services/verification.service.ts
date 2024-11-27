import { Injectable, Logger } from "@nestjs/common";
import { EmailService } from "src/modules/email/email.service";
import { PrismaService } from "../../prisma/prisma.service";
import { TokenService } from "../../token/token.service";
import {
  EmailAlreadyVerifiedException,
  EmailNotFoundException,
  InvalidVerificationTokenException,
  NewVerificationEmailSentException,
  ResendVerificationEmailFailedException,
} from "../exceptions/auth.exceptions";

interface VerificationData {
  id: string;
  token: string;
  email: string;
  expires: Date;
  user: {
    id: string;
    email: string;
    emailVerified: Date | null;
    firstName: string | null;
  } | null;
}

@Injectable()
export class VerificationService {
  private readonly logger = new Logger(VerificationService.name);

  constructor(
    private prisma: PrismaService,
    private tokenService: TokenService,
    private emailService: EmailService,
  ) {}

  async verifyEmail(token: string) {
    try {
      this.logger.log(
        `Starting email verification process for token: ${token}`,
      );

      // Step 1: Retrieve and validate verification data
      const verificationData = await this.getVerificationData(token);

      // Step 2: Validate verification status
      await this.validateVerificationStatus(verificationData);

      // Step 3: Handle expired token if necessary
      await this.handleExpiredToken(verificationData);

      // Step 4: Complete verification process
      await this.completeVerification(verificationData);

      this.logger.log(
        `Successfully verified email for user: ${verificationData.user?.id}`,
      );
      return {
        message: "Email verified successfully",
      };
    } catch (error) {
      this.handleVerificationError(error);
    }
  }

  private async getVerificationData(token: string): Promise<VerificationData> {
    this.logger.debug(`Retrieving verification data for token: ${token}`);

    const verificationData =
      await this.prisma.customVerificationToken.findUnique({
        where: { token },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              emailVerified: true,
              firstName: true,
            },
          },
        },
      });

    if (!verificationData) {
      this.logger.warn(`Invalid verification token attempted: ${token}`);
      throw new InvalidVerificationTokenException();
    }

    if (!verificationData.user) {
      this.logger.error(`User not found for token: ${token}`);
      throw new EmailNotFoundException();
    }

    return verificationData;
  }

  private async validateVerificationStatus(
    verificationData: VerificationData,
  ): Promise<void> {
    if (verificationData.user?.emailVerified) {
      await this.tokenService.deleteVerificationToken(verificationData.id);
      this.logger.warn(
        `Already verified email attempt: ${verificationData.email}`,
      );
      throw new EmailAlreadyVerifiedException();
    }
  }

  private async handleExpiredToken(
    verificationData: VerificationData,
  ): Promise<void> {
    const now = new Date();
    if (verificationData.expires <= now) {
      await this.sendNewVerificationEmail(verificationData);
    }
  }

  private async sendNewVerificationEmail(
    verificationData: VerificationData,
  ): Promise<never> {
    try {
      this.logger.debug(
        `Generating new verification token for: ${verificationData.email}`,
      );

      const newToken = await this.tokenService.generateVerificationToken({
        userId: verificationData.user?.id,
        email: verificationData.email,
      });

      const emailResult = await this.emailService.sendVerificationEmail(
        verificationData.email,
        newToken.token,
        verificationData.user?.firstName ?? undefined,
      );

      if (!emailResult.success) {
        await this.tokenService.deleteVerificationToken(newToken.id);
        this.logger.error(
          `Failed to send new verification email to: ${verificationData.email}`,
        );
        throw new ResendVerificationEmailFailedException();
      }

      this.logger.log(
        `Sent new verification email to: ${verificationData.email}`,
      );
      throw new NewVerificationEmailSentException();
    } catch (error) {
      if (error instanceof NewVerificationEmailSentException) {
        throw error;
      }
      this.logger.error(`Error handling expired token: ${error.message}`);
      throw new ResendVerificationEmailFailedException();
    }
  }

  private async completeVerification(
    verificationData: VerificationData,
  ): Promise<void> {
    this.logger.debug(
      `Completing verification for user: ${verificationData.user?.id}`,
    );

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: verificationData.user?.id },
        data: {
          emailVerified: new Date(),
          email: verificationData.email,
        },
      });

      await tx.customVerificationToken.delete({
        where: { id: verificationData.id },
      });
    });
  }

  private handleVerificationError(error: unknown): never {
    if (
      error instanceof InvalidVerificationTokenException ||
      error instanceof EmailAlreadyVerifiedException ||
      error instanceof NewVerificationEmailSentException ||
      error instanceof ResendVerificationEmailFailedException ||
      error instanceof EmailNotFoundException
    ) {
      throw error;
    }

    this.logger.error("Unexpected error during email verification:", error);
    throw error;
  }
}
