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

      // Check if email is already verified
      if (verificationData.user.emailVerified) {
        await this.tokenService.deleteVerificationToken(verificationData.id);
        this.logger.warn(
          `Already verified email attempt: ${verificationData.email}`,
        );
        throw new EmailAlreadyVerifiedException();
      }

      // Check if token has expired
      const now = new Date();
      if (verificationData.expires <= now) {
        try {
          // Generate new token
          const newToken = await this.tokenService.generateVerificationToken({
            userId: verificationData.user.id,
            email: verificationData.email,
          });

          // Send new verification email
          const emailResult = await this.emailService.sendVerificationEmail(
            verificationData.email,
            newToken.token,
            verificationData.user.firstName,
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

      // Verify email and delete token in a transaction
      await this.prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: verificationData.user.id },
          data: {
            emailVerified: new Date(),
            email: verificationData.email,
          },
        });

        await tx.customVerificationToken.delete({
          where: { id: verificationData.id },
        });
      });

      this.logger.log(
        `Successfully verified email for user: ${verificationData.user.id}`,
      );
      return {
        message: "Email verified successfully",
      };
    } catch (error) {
      // Re-throw known exceptions
      if (
        error instanceof InvalidVerificationTokenException ||
        error instanceof EmailAlreadyVerifiedException ||
        error instanceof NewVerificationEmailSentException ||
        error instanceof ResendVerificationEmailFailedException ||
        error instanceof EmailNotFoundException
      ) {
        throw error;
      }

      // Log unexpected errors
      this.logger.error(
        `Unexpected error during email verification: ${error.message}`,
      );
      throw error;
    }
  }
}
