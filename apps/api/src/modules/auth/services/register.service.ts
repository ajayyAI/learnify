import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { getHashedUserIp } from "src/common/utils/get-hased-ip";
import { EmailService } from "../../email/email.service";
import { TokenService } from "../../token/token.service";
import { UserService } from "../../user/user.service";
import { RegisterDto } from "../dto/register.dto";
import {
  AccountLimitException,
  EmailExistsException,
  EmailSendFailedException,
  EmailVerificationFailedException,
  IpValidationException,
} from "../exceptions/auth.exceptions";

@Injectable()
export class RegisterService {
  private readonly logger = new Logger(RegisterService.name);
  private readonly MAX_ACCOUNTS_PER_IP = 3;

  constructor(
    private config: ConfigService,
    private userService: UserService,
    private tokenService: TokenService,
    private emailService: EmailService,
  ) {}

  async register(dto: RegisterDto, ip: string) {
    try {
      this.logger.log(`Starting registration process for email: ${dto.email}`);

      // Hash the IP address for privacy
      const hashedIp = await getHashedUserIp(ip);
      if (!hashedIp) {
        this.logger.error(`IP hashing failed for IP: ${ip}`);
        throw new IpValidationException();
      }

      // Check if user has exceeded account limit for this IP
      const isProduction = this.config.get("NODE_ENV") === "production";
      if (isProduction) {
        const existingAccounts =
          await this.userService.countUsersByIp(hashedIp);
        if (existingAccounts >= this.MAX_ACCOUNTS_PER_IP) {
          this.logger.warn(`Account limit reached for IP hash: ${hashedIp}`);
          throw new AccountLimitException();
        }
      }

      // Check if email already exists
      const existingUser = await this.userService.findByEmail(dto.email);
      if (existingUser) {
        this.logger.warn(
          `Registration attempted with existing email: ${dto.email}`,
        );
        throw new EmailExistsException();
      }

      // Verify email with AWS SES before proceeding // TODO: make sure this is needed or can be removed
      const verificationResult = await this.emailService.verifyEmailAddress(
        dto.email,
      );
      if (!verificationResult.success) {
        this.logger.error(
          { error: verificationResult.error },
          `Failed to verify email: ${dto.email}`,
        );
        throw new EmailVerificationFailedException();
      }

      // Create user with verification token
      const verificationToken =
        await this.userService.createUserWithVerificationToken({
          email: dto.email,
          password: dto.password,
          firstName: dto.name,
          lastName: dto.name,
          ip: hashedIp,
        });

      // Send verification email
      const emailResult = await this.emailService.sendVerificationEmail(
        verificationToken.email,
        verificationToken.token,
        dto.name,
      );
      if (!emailResult.success) {
        this.logger.error(`Failed to send verification email to: ${dto.email}`);
        // Cleanup the token if email sending fails
        await this.tokenService.deleteVerificationToken(verificationToken.id);
        throw new EmailSendFailedException();
      }

      this.logger.log(
        `Successfully registered user: ${dto.email}, verification email sent`,
      );

      return { success: "Success! Check your inbox to verify your account" };
    } catch (error) {
      if (
        error instanceof IpValidationException ||
        error instanceof AccountLimitException ||
        error instanceof EmailExistsException ||
        error instanceof EmailSendFailedException
      ) {
        throw error;
      }

      // Log unexpected errors
      this.logger.error(
        `Unexpected error during registration: ${error.message}`,
      );
      throw error;
    }
  }
}
