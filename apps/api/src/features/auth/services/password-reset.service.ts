import { Injectable } from "@nestjs/common";
import { hash } from "argon2";
import { EmailService } from "src/infrastructure/email/email.service";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import {
  EmailNotVerifiedException,
  InvalidResetToken,
  PasswordResetFailed,
  ResetTokenExpired,
} from "../exceptions/auth.exceptions";
import { JwtService } from "../jwt/jwt.service";
import { BaseAuthService } from "./base-auth.service";
import { UserService } from "src/features/user/user.service";
import { TokenService } from "src/features/token/token.service";
import { AuthProvider } from "@prisma/client";

@Injectable()
export class PasswordResetService extends BaseAuthService {
  constructor(
    private readonly userService: UserService,
    private readonly tokenService: TokenService,
    private readonly emailService: EmailService,
    prismaService: PrismaService,
    jwtService: JwtService,
  ) {
    super(prismaService, jwtService);
  }

  /**
   * Initiate password reset flow
   */
  async initiateReset(email: string) {
    try {
      const user = await this.userService.findByEmail(email);
      if (!user) {
        // For security, don't reveal if email exists
        return { message: "Check your email for password reset instructions." };
      }

      if (!user.emailVerified) {
        throw new EmailNotVerifiedException();
      }

      await this.prismaService.$transaction(async (tx) => {
        const { token, expires, hashedToken } =
          this.tokenService.generateSecureToken(
            { durationMs: 3600 * 1000 }, // 1 hour
          );

        // Store reset token
        await tx.passwordResetToken.upsert({
          where: { email },
          create: {
            email,
            token: hashedToken, // store hashed token
            expires,
          },
          update: {
            token: hashedToken,
            expires,
          },
        });

        // Send reset email
        await this.emailService.sendPasswordResetEmail(
          email,
          token, // send plain token to user
          user.name || "",
        );
      });

      this.logger.log(`Password reset initiated for: ${email}`);
      return { message: "Check your email for password reset instructions." };
    } catch (error) {
      this.logger.error("Failed to initiate password reset:", error);
      // For security, don't reveal specific errors
      return { message: "Check your email for password reset instructions." };
    }
  }

  /**
   * Complete password reset with token
   */
  async resetPassword(token: string, newPassword: string) {
    try {
      return await this.prismaService.$transaction(async (tx) => {
        // Validate token
        const resetToken = await this.validateResetToken(token);

        // Hash new password
        const hashedPassword = await hash(newPassword);

        // Get user before update to check current state
        const existingUser = await tx.user.findUnique({
          where: { email: resetToken.email },
          include: {
            accounts: {
              where: { provider: AuthProvider.CREDENTIALS },
            },
          },
        });

        if (!existingUser) {
          throw new PasswordResetFailed();
        }

        // Prepare update data with potential nested account creation
        // biome-ignore lint/suspicious/noExplicitAny: <explanation>
        const updateData: any = {
          password: hashedPassword,
        };

        // Only update emailVerified if not already verified
        if (!existingUser.emailVerified) {
          updateData.emailVerified = new Date();
        }

        // If user doesn't have CREDENTIALS provider, include account creation in update
        if (existingUser.accounts.length === 0) {
          updateData.accounts = {
            create: {
              provider: AuthProvider.CREDENTIALS,
              providerAccountId: existingUser.email,
            },
          };
          this.logger.log(
            `Adding CREDENTIALS provider for user: ${existingUser.email}`,
          );
        }

        // Update user and potentially create account in one operation
        const user = await tx.user.update({
          where: { email: resetToken.email },
          data: updateData,
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
            image: true,
            emailVerified: true,
            createdAt: true,
          },
        });

        // Invalidate all existing sessions for security
        await tx.session.deleteMany({
          where: { userId: user.id },
        });

        // Remove used token
        await this.tokenService.deletePasswordResetToken(token);

        return {
          message:
            "Password reset successful. Please login with your new password.",
        };
      });
    } catch (error) {
      this.logger.error("Password reset failed:", error);
      throw error;
    }
  }

  /**
   * Validate reset token
   */
  private async validateResetToken(token: string) {
    const resetToken = await this.tokenService.findPasswordResetToken(token);

    if (!resetToken) {
      throw new InvalidResetToken();
    }

    if (resetToken.expires < new Date()) {
      // Clean up expired token
      await this.tokenService.deletePasswordResetToken(token);
      throw new ResetTokenExpired();
    }

    return resetToken;
  }
}
