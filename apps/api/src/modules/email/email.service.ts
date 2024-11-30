import {
  SESClient,
  SendEmailCommand,
  VerifyEmailIdentityCommand,
} from "@aws-sdk/client-ses";
import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { render } from "@react-email/render";
import { TwoFactorEmail } from "./templates/two-factor";
import {
  VerificationEmail,
  VerificationEmailProps,
} from "./templates/verification";

@Injectable()
export class EmailService {
  private readonly sesClient: SESClient;
  private readonly fromEmail: string;
  private readonly logger = new Logger(EmailService.name);

  constructor(private readonly configService: ConfigService) {
    this.sesClient = new SESClient({
      region: this.configService.get("AWS_REGION"),
      credentials: {
        accessKeyId: this.configService.get("AWS_ACCESS_KEY_ID"),
        secretAccessKey: this.configService.get("AWS_SECRET_ACCESS_KEY"),
      },
    });
    this.fromEmail = this.configService.get("AWS_SES_FROM_EMAIL");
  }

  async verifyEmailAddress(
    email: string,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const command = new VerifyEmailIdentityCommand({
        EmailAddress: email,
      });
      await this.sesClient.send(command);
      this.logger.log(`Verification email sent to ${email}`);
      return { success: true };
    } catch (error) {
      this.logger.error({ error }, `Failed to verify email address: ${email}`);
      return { success: false, error: error.message };
    }
  }

  private async sendEmail(to: string, subject: string, html: string) {
    const command = new SendEmailCommand({
      Source: this.fromEmail,
      Destination: {
        ToAddresses: [to],
      },
      Message: {
        Subject: {
          Data: subject,
          Charset: "UTF-8",
        },
        Body: {
          Html: {
            Data: html,
            Charset: "UTF-8",
          },
        },
      },
    });

    try {
      const result = await this.sesClient.send(command);
      this.logger.log(`Email sent successfully to ${to}`);
      return { success: true, messageId: result.MessageId };
    } catch (error) {
      this.logger.error({ error }, `Failed to send email to ${to}`);
      return { success: false, error: error.message };
    }
  }

  async sendVerificationEmail(email: string, token: string, userName?: string) {
    const verificationUrl = `${this.configService.get("APP_URL")}/verify-email?token=${token}`;

    const props: VerificationEmailProps = {
      verificationUrl,
      userName,
    };

    const emailHtml = await render(VerificationEmail(props));

    return this.sendEmail(email, "Verify your email address", emailHtml);
  }

  async sendTwoFactorTokenEmail(
    email: string,
    token: string,
    userName?: string,
  ) {
    const emailHtml = await render(
      TwoFactorEmail({
        token,
        userName,
        expirationInMinutes: 60,
      }),
    );

    return this.sendEmail(
      email,
      "Your Two-Factor Authentication Code",
      emailHtml,
    );
  }

  /**
   * Send password reset email
   */
  async sendPasswordResetEmail(
    email: string,
    token: string,
    name: string,
  ): Promise<{ success: boolean }> {
    try {
      const resetUrl = `${this.configService.get('CLIENT_URL')}/auth/reset-password?token=${token}`;
      
      const emailContent = `
        <h2>Reset Your Password</h2>
        <p>Hello ${name || 'there'},</p>
        <p>You recently requested to reset your password. Click the button below to proceed:</p>
        <a href="${resetUrl}" style="display: inline-block; background-color: #4CAF50; color: white; padding: 14px 25px; text-align: center; text-decoration: none; font-size: 16px; margin: 4px 2px; cursor: pointer; border-radius: 4px;">Reset Password</a>
        <p>This link will expire in 1 hour for security reasons.</p>
        <p>If you did not request this reset, please ignore this email or contact support if you have concerns.</p>
        <p style="color: #666; font-size: 14px;">Note: If you use social login (Google, etc.), setting a password will allow you to also login with email/password.</p>
      `;

      await this.sendEmail(email, 'Reset Your Password', emailContent);

      return { success: true };
    } catch (error) {
      this.logger.error('Failed to send password reset email:', error);
      return { success: false };
    }
  }
}
