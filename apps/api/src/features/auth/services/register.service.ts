import { Injectable, Logger } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { TokenService } from "src/features/token/token.service";
import { UserService } from "src/features/user/user.service";
import { EmailService } from "src/infrastructure/email/email.service";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { AuthProvider } from "src/shared/types/user.types";
import { RegisterDto } from "../dto/register.dto";
import {
  EmailExistsException,
  EmailSendFailedException,
  EmailVerificationFailedException,
  FailedToStoreVerificationToken,
  VerificationTokenExists,
} from "../exceptions/auth.exceptions";

@Injectable()
export class RegisterService {
  private readonly logger = new Logger(RegisterService.name);

  constructor(
    private readonly emailService: EmailService,
    private readonly userService: UserService,
    private readonly tokenService: TokenService,
    private readonly prismaService: PrismaService,
  ) {}

  /**
   * Main registration flow
   */
  async register(dto: RegisterDto) {
    this.logger.log(`Starting registration process for email: ${dto.email}`);

    try {
      // Check existing user and handle unverified cases
      const existingUserResult = await this.handleExistingUser(dto);
      if (existingUserResult) {
        return existingUserResult;
      }

      // If no existing user or verification needed, proceed with new registration
      return await this.prismaService.transaction(async (prisma) => {
        const user = await this.createUser(dto, prisma);
        await this.verifyEmailWithSES(user.email);
        await this.createAndSendVerificationToken(user, prisma);

        return this.createSuccessResponse(user);
      });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Handle existing user scenarios
   */
  private async handleExistingUser(dto: RegisterDto) {
    const existingUser = await this.userService.findByEmail(dto.email);
    if (!existingUser) {
      return null;
    }

    if (existingUser.emailVerified) {
      this.logger.warn(
        `Registration attempted with verified email: ${dto.email}`,
      );
      throw new EmailExistsException();
    }

    // Handle unverified user
    return await this.handleUnverifiedUser(existingUser);
  }

  /**
   * Handle unverified user scenarios
   */
  private async handleUnverifiedUser(user: { email: string; name: string }) {
    return await this.prismaService.transaction(async (prisma) => {
      // Check for existing token
      const existingToken =
        await this.tokenService.findVerificationTokenByEmail(user.email);

      if (existingToken && existingToken.expires > new Date()) {
        // Token exists and is still valid
        this.logger.log(`Valid verification token exists for: ${user.email}`);
        throw new VerificationTokenExists();
      }

      // Deleting the existing token[[happens inside tokenService]] and Create and send new verification token
      await this.createAndSendVerificationToken(user, prisma);

      return {
        message:
          "New verification email has been sent. Please check your inbox.",
        email: user.email,
      };
    });
  }

  /**
   * Create new user
   */
  private async createUser(dto: RegisterDto, prisma: Prisma.TransactionClient) {
    return await this.userService.create(
      {
        email: dto.email,
        password: dto.password,
        name: dto.name,
        provider: AuthProvider.CREDENTIALS,
      },
      prisma,
    );
  }

  /**
   * Verify email with AWS SES
   */
  private async verifyEmailWithSES(email: string): Promise<void> {
    const verificationResult =
      await this.emailService.verifyEmailAddress(email);
    if (!verificationResult.success) {
      throw new EmailVerificationFailedException();
    }
  }

  /**
   * Create and send verification token
   */
  private async createAndSendVerificationToken(
    user: { email: string; name: string },
    prisma: Prisma.TransactionClient,
  ): Promise<void> {
    const { token, expires } = this.tokenService.generateSecureToken(
      { durationMs: 3600 * 1000 }, // 1 hour
    );

    const tokenResult = await this.tokenService.storeVerificationToken(
      {
        token,
        email: user.email,
        expires,
      },
      prisma,
    );

    if (!tokenResult) {
      this.logger.error(
        `Failed to store verification token for: ${user.email}`,
      );
      throw new FailedToStoreVerificationToken();
    }

    const emailResult = await this.emailService.sendVerificationEmail(
      user.email,
      token,
      user.name,
    );

    if (!emailResult.success) {
      this.logger.error(`Failed to send verification email to: ${user.email}`);
      throw new EmailSendFailedException();
    }

    this.logger.log(
      `Successfully created and sent verification token to: ${user.email}`,
    );
  }

  /**
   * Create success response
   */
  private createSuccessResponse(user: {
    id: string;
    email: string;
  }) {
    return {
      message:
        "Registration successful. Please check your email for verification.",
      userId: user.id,
      email: user.email,
    };
  }
}
