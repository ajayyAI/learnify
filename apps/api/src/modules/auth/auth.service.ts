import { Injectable, Logger } from "@nestjs/common";
import { EmailService } from "../email/email.service";
import { TokenService } from "../token/token.service";
import { UserService } from "../user/user.service";
import { RegisterDto } from "./dto/register.dto";
import {
  EmailExistsException,
  EmailSendFailedException,
  EmailVerificationFailedException,
  RegistrationFailedException,
} from "./exceptions/auth.exceptions";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  constructor(
    private readonly emailService: EmailService,
    private readonly userService: UserService,
    private readonly tokenService: TokenService,
    private readonly prismaService: PrismaService,
  ) {}

  async register(dto: RegisterDto) {
    this.logger.log(`Starting registration process for email: ${dto.email}`);

    // Check for existing user first, before starting transaction
    const existingUser = await this.userService.findByEmail(dto.email);
    if (existingUser) {
      this.logger.warn(
        `Registration attempted with existing email: ${dto.email}`,
      );
      throw new EmailExistsException();
    }

    try {
      // Start a transaction for atomic operations
      return await this.prismaService.transaction(async (prisma) => {
        // Create user with hashed password
        const user = await this.userService.create(
          {
            email: dto.email,
            password: dto.password,
            name: dto.name,
          },
          prisma
        );

        // Verify email address with AWS SES
        const verificationResult =
        await this.emailService.verifyEmailAddress(user.email);
        if (!verificationResult.success) {
            throw new EmailVerificationFailedException();
        }

        // Generate email verification token
        const { token, expires } =
          this.tokenService.generateUUIDTokenAndExpiration(3600 * 1000); // 1 hour

        try {
          // Store verification token
         await this.tokenService.storeVerificationToken(
            {
              token,
              email: user.email,
              expires,
            },
            prisma
          );

          // Send verification email
          const emailResult = await this.emailService.sendVerificationEmail(
            user.email,
            token,
            user.name,
          );

          if (!emailResult.success) {
            this.logger.error(
              `Failed to send verification email to: ${user.email}`,
            );
            throw new EmailSendFailedException();
          }

          this.logger.log(
            `Successfully registered user: ${dto.email}, verification email sent`,
          );

          return {
            message:
              "Registration successful. Please check your email for verification.",
            userId: user.id,
            email: user.email,
          };
        } catch (error) {
          this.logger.error(
            `Failed in email verification process for: ${user.email}`,
            error,
          );
          // Transaction will be rolled back
          throw error;
        }
      });
    } catch (error) {
      this.logger.error(`Registration failed for email ${dto.email}:`, error);
      
      // Rethrow specific exceptions
      if (error instanceof EmailVerificationFailedException || 
          error instanceof EmailSendFailedException) {
        throw error;
      }
      
      // For unexpected errors
      throw new RegistrationFailedException(
        "Failed to complete registration. Please try again later."
      );
    }
  }

}
