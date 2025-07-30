import { EmailService } from '@/infrastructure/email/email.service';
import { Logger } from '@nestjs/common';

/**
 * Email helper to bridge EmailService with Better Auth configuration
 * This uses a singleton pattern to access EmailService outside of NestJS DI
 */
class EmailHelper {
  private readonly logger = new Logger(EmailHelper.name);
  private emailService: EmailService | null = null;

  /**
   * Initialize the email service instance
   * This should be called during app startup
   */
  setEmailService(service: EmailService) {
    this.emailService = service;
  }

  /**
   * Send password reset email
   */
  async sendPasswordResetEmail(params: {
    to: string;
    url: string;
    name: string;
  }) {
    if (!this.emailService) {
      this.logger.warn(
        'EmailService not initialized, skipping password reset email send',
      );
      return;
    }

    try {
      return await this.emailService.sendPasswordResetEmail(params);
    } catch (error) {
      this.logger.error('Failed to send password reset email:', error);
      throw error;
    }
  }

  /**
   * Send verification email
   */
  async sendVerificationEmail(params: {
    to: string;
    url: string;
    name: string;
  }) {
    if (!this.emailService) {
      this.logger.warn(
        'EmailService not initialized, skipping verification email send',
      );
      return;
    }

    try {
      return await this.emailService.sendVerificationEmail(params);
    } catch (error) {
      this.logger.error('Failed to send verification email:', error);
      throw error;
    }
  }

  /**
   * Send magic link email
   */
  async sendMagicLinkEmail(params: { to: string; url: string }) {
    if (!this.emailService) {
      this.logger.warn(
        'EmailService not initialized, skipping magic link email send',
      );
      return;
    }

    try {
      return await this.emailService.sendMagicLinkEmail(params);
    } catch (error) {
      this.logger.error('Failed to send magic link email:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const emailHelper = new EmailHelper();

import { EmailModule } from '@/infrastructure/email/email.module';
import { Module, OnApplicationBootstrap } from '@nestjs/common';

@Module({
  imports: [EmailModule],
})
export class EmailHelperModule implements OnApplicationBootstrap {
  constructor(private emailService: EmailService) {}

  onApplicationBootstrap() {
    // Initialize the email helper with the injected service
    emailHelper.setEmailService(this.emailService);
  }
}
