import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PinoLogger } from "nestjs-pino";
import {
  AccountLimitException,
  EmailExistsException,
  EmailSendFailedException,
  EmailVerificationFailedException,
  IpValidationException,
} from "src/common/exceptions/auth.exceptions";
import { getHashedUserIp } from "src/common/utils/get-hased-ip";
import { messages } from "../../common/helpers/messages";
import { EmailService } from "../email/email.service";
import { TokenService } from "../token/token.service";
import { UserService } from "../user/user.service";
import { RegisterDto } from "./dto/register.dto";

@Injectable()
export class AuthService {
  constructor(
    private config: ConfigService,
    private userService: UserService,
    private tokenService: TokenService,
    private emailService: EmailService,
    private logger: PinoLogger,
  ) {
    this.logger.setContext(AuthService.name);
  }

  async register(dto: RegisterDto, ip: string) {
    const hashedIp = await getHashedUserIp(ip);
    if (!hashedIp) {
      throw new IpValidationException();
    }

    const isProduction = this.config.get("NODE_ENV") === "production";
    if (isProduction) {
      const registrationCount =
        await this.userService.countRegistrationsByIp(hashedIp);
      if (registrationCount >= 5) {
        throw new AccountLimitException();
      }
    }

    // Check if user exists
    const userExists = await this.userService.checkUserExists(dto.email);
    if (userExists) {
      throw new EmailExistsException();
    }

    // Verify email with AWS SES before proceeding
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
    const verificationToken = await this.userService.createUser({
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
      // Cleanup the token if email sending fails
      await this.tokenService.deleteVerificationToken(verificationToken.id);
      throw new EmailSendFailedException();
    }

    return { success: messages.register.success.REGISTRATION_COMPLETE };
  }
}
