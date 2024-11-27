import { Injectable, Logger } from "@nestjs/common";
import { verify } from "argon2";
import { EmailService } from "src/modules/email/email.service";
import { TokenService } from "src/modules/token/token.service";
import { UserService } from "src/modules/user/user.service";
import { UserLoginAuthData } from "src/modules/user/user.types";
import { LoginDto } from "../dto/login.dto";
import {
  EmailNotVerifiedException,
  EmailNotVerifiedResendVerificationEmailFailed,
  InvalidCredentialsException,
  InvalidTwoFactorCodeException,
  TwoFactorCodeSendFailedException,
  TwoFactorRequiredException,
  TwoFactorTokenExpiredException,
} from "../exceptions/auth.exceptions";

@Injectable()
export class LoginService {
  private readonly logger = new Logger(LoginService.name);

  constructor(
    private userService: UserService,
    private tokenService: TokenService,
    private emailService: EmailService,
  ) {}

  async login(dto: LoginDto) {
    try {
      this.logger.log(`Starting login process for email: ${dto.email}`);

      // Step 1: Validate user credentials
      const userData = await this.validateUserCredentials(dto);

      // Step 2: Handle email verification
      await this.handleEmailVerification(userData);

      // Step 3: Handle two-factor authentication
      const twoFactorResult = await this.handleTwoFactorAuth(dto, userData);
      if (twoFactorResult) {
        return twoFactorResult;
      }

      // Step 4: Return successful login response
      return this.generateSuccessResponse(userData.user);
    } catch (error) {
      this.handleLoginError(error, dto.email);
    }
  }

  private async validateUserCredentials(dto: LoginDto) {
    this.logger.debug(`Validating credentials for email: ${dto.email}`);

    const userData = await this.userService.getUserLoginAuthData(dto.email);
    const { user } = userData;

    if (!(user?.email && user?.password)) {
      this.logger.warn(`Invalid login attempt - user not found: ${dto.email}`);
      throw new InvalidCredentialsException();
    }

    const isPasswordValid = await verify(user.password, dto.password);
    if (!isPasswordValid) {
      this.logger.warn(`Invalid password provided for email: ${dto.email}`);
      throw new InvalidCredentialsException();
    }

    return userData;
  }

  private async handleEmailVerification(userData: UserLoginAuthData) {
    const { user, activeCustomVerificationToken } = userData;

    if (!user.emailVerified) {
      this.logger.debug(`Handling unverified email for user: ${user.email}`);

      if (activeCustomVerificationToken) {
        throw new EmailNotVerifiedException();
      }

      const newToken = await this.tokenService.generateVerificationToken({
        userId: user.id,
        email: user.email,
      });

      const emailResult = await this.emailService.sendVerificationEmail(
        user.email,
        newToken.token,
        user.firstName ?? undefined,
      );

      if (!emailResult.success) {
        await this.tokenService.deleteVerificationToken(newToken.id);
        this.logger.error(
          `Failed to send verification email to: ${user.email}`,
        );
        throw new EmailNotVerifiedResendVerificationEmailFailed();
      }

      this.logger.log(`Sent new verification email to: ${user.email}`);
      throw new EmailNotVerifiedException();
    }
  }

  private async handleTwoFactorAuth(
    dto: LoginDto,
    userData: UserLoginAuthData,
  ) {
    const { user, activeTwoFactorToken } = userData;

    if (!user.isTwoFactorEnabled) {
      return null;
    }

    if (dto.twoFactorCode) {
      return this.validateTwoFactorCode(
        dto.twoFactorCode,
        activeTwoFactorToken,
        user,
      );
    }

    return await this.sendNewTwoFactorCode(user, activeTwoFactorToken);
  }

  private async validateTwoFactorCode(
    code: string,
    activeToken: UserLoginAuthData["activeTwoFactorToken"],
    user: UserLoginAuthData["user"],
  ) {
    if (!activeToken) {
      throw new TwoFactorTokenExpiredException();
    }

    if (activeToken.token !== code) {
      throw new InvalidTwoFactorCodeException();
    }

    await this.tokenService.consumeTwoFactorToken(activeToken.token, user.id);
    return null;
  }

  private async sendNewTwoFactorCode(
    user: UserLoginAuthData["user"],
    activeTwoFactorToken: UserLoginAuthData["activeTwoFactorToken"],
  ) {
    if (!activeTwoFactorToken) {
      const twoFactorToken = await this.tokenService.generateTwoFactorToken(
        user.id,
        user.email,
      );

      const emailResult = await this.emailService.sendTwoFactorTokenEmail(
        user.email,
        twoFactorToken.token,
        user.firstName ?? undefined,
      );

      if (!emailResult.success) {
        throw new TwoFactorCodeSendFailedException();
      }
    }

    this.logger.log(`2FA code sent to: ${user.email}`);
    return { twoFactor: true };
  }

  private generateSuccessResponse(user: UserLoginAuthData["user"]) {
    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        emailVerified: user.emailVerified,
        role: user.role,
        image: user.image,
        isOauth: false,
        isTwoFactorEnabled: user.isTwoFactorEnabled,
      },
    };
  }

  private handleLoginError(error: unknown, email: string) {
    if (
      error instanceof InvalidCredentialsException ||
      error instanceof EmailNotVerifiedException ||
      error instanceof TwoFactorRequiredException ||
      error instanceof InvalidTwoFactorCodeException ||
      error instanceof TwoFactorTokenExpiredException ||
      error instanceof TwoFactorCodeSendFailedException ||
      error instanceof EmailNotVerifiedResendVerificationEmailFailed
    ) {
      throw error;
    }

    this.logger.error(`Unexpected login error for ${email}:`, error);
    throw new Error("An unexpected error occurred during login");
  }
}
