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

      // Step 1: Validate IP and check account limits
      const hashedIp = await this.validateIpAndAccountLimits(ip);

      // Step 2: Check for existing user
      await this.checkExistingUser(dto.email);

      // Step 3: Verify email with AWS SES
      await this.verifyEmailAddress(dto.email);

      // Step 4: Create user and send verification email
      const result = await this.createUserAndSendVerification(dto, hashedIp);

      this.logger.log(
        `Successfully registered user: ${dto.email}, verification email sent`,
      );

      return result;
    } catch (error) {
      this.handleRegistrationError(error, dto.email);
    }
  }

  private async validateIpAndAccountLimits(ip: string): Promise<string> {
    this.logger.debug(
      `Validating IP and checking account limits for IP: ${ip}`,
    );

    const hashedIp = await getHashedUserIp(ip);
    if (!hashedIp) {
      this.logger.error(`IP hashing failed for IP: ${ip}`);
      throw new IpValidationException();
    }

    const isProduction = this.config.get("NODE_ENV") === "production";
    if (isProduction) {
      await this.checkAccountLimit(hashedIp);
    }

    return hashedIp;
  }

  private async checkAccountLimit(hashedIp: string): Promise<void> {
    const existingAccounts = await this.userService.countUsersByIp(hashedIp);
    if (existingAccounts >= this.MAX_ACCOUNTS_PER_IP) {
      this.logger.warn(`Account limit reached for IP hash: ${hashedIp}`);
      throw new AccountLimitException();
    }
  }

  private async checkExistingUser(email: string): Promise<void> {
    this.logger.debug(`Checking for existing user with email: ${email}`);

    const existingUser = await this.userService.findByEmail(email);
    if (existingUser) {
      this.logger.warn(`Registration attempted with existing email: ${email}`);
      throw new EmailExistsException();
    }
  }

  private async verifyEmailAddress(email: string): Promise<void> {
    this.logger.debug(`Verifying email address: ${email}`);

    const verificationResult =
      await this.emailService.verifyEmailAddress(email);
    if (!verificationResult.success) {
      this.logger.error(
        { error: verificationResult.error },
        `Failed to verify email: ${email}`,
      );
      throw new EmailVerificationFailedException();
    }
  }

  private async createUserAndSendVerification(
    dto: RegisterDto,
    hashedIp: string,
  ) {
    this.logger.debug(
      `Creating user and sending verification email for: ${dto.email}`,
    );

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
    await this.sendVerificationEmail(verificationToken);

    return { success: "Success! Check your inbox to verify your account" };
  }

  private async sendVerificationEmail(verificationToken: {
    id: string;
    email: string;
    token: string;
    name?: string;
  }) {
    const emailResult = await this.emailService.sendVerificationEmail(
      verificationToken.email,
      verificationToken.token,
      verificationToken.name,
    );

    if (!emailResult.success) {
      this.logger.error(
        `Failed to send verification email to: ${verificationToken.email}`,
      );
      // Cleanup the token if email sending fails
      await this.tokenService.deleteVerificationToken(verificationToken.id);
      throw new EmailSendFailedException();
    }

    return emailResult;
  }

  private handleRegistrationError(error: unknown, email: string): never {
    if (
      error instanceof IpValidationException ||
      error instanceof AccountLimitException ||
      error instanceof EmailExistsException ||
      error instanceof EmailSendFailedException ||
      error instanceof EmailVerificationFailedException
    ) {
      throw error;
    }

    this.logger.error(
      `Unexpected error during registration for ${email}:`,
      error,
    );
    throw error;
  }
}
