import { AppConfigService } from '@/core/config/config.service';
import { Injectable } from '@nestjs/common';
import { Resend } from 'resend';
import { EmailTemplateService } from './templates/template-renderer';

interface EmailOptions {
  to: string | string[];
  subject: string;
  from?: string;
  replyTo?: string;
  html: string;
}

@Injectable()
export class EmailService {
  private resend: Resend;
  private defaultFromEmail: string;

  constructor(
    private configService: AppConfigService,
    private emailTemplateService: EmailTemplateService,
  ) {
    this.resend = new Resend(configService.get('RESEND_API_KEY'));
    this.defaultFromEmail =
      configService.get('EMAIL_FROM') || 'Learnify <noreply@learnify.io>';
  }

  async sendEmail({
    to,
    subject,
    from = this.defaultFromEmail,
    replyTo,
    html,
  }: EmailOptions) {
    return await this.resend.emails.send({
      from,
      to,
      subject,
      replyTo,
      html,
    });
  }

  async sendVerificationEmail(options: {
    to: string;
    url: string;
    name?: string;
  }) {
    const html = await this.emailTemplateService.renderVerificationEmail({
      url: options.url,
      name: options.name,
    });

    return this.sendEmail({
      to: options.to,
      subject: 'Verify your email address',
      html,
    });
  }

  async sendPasswordResetEmail(options: {
    to: string;
    url: string;
    name?: string;
  }) {
    const html = await this.emailTemplateService.renderPasswordResetEmail({
      url: options.url,
      name: options.name,
    });

    return this.sendEmail({
      to: options.to,
      subject: 'Reset your password',
      html,
    });
  }

  async sendMagicLinkEmail(options: {
    to: string;
    url: string;
    name?: string;
  }) {
    const html = await this.emailTemplateService.renderMagicLinkEmail({
      url: options.url,
      name: options.name,
    });

    return this.sendEmail({
      to: options.to,
      subject: 'Your sign-in link',
      html,
    });
  }

  async sendInstructorInviteEmail(options: {
    to: string;
    url: string;
    name?: string;
    courseTitle: string;
  }) {
    const html = await this.emailTemplateService.renderInstructorInviteEmail({
      url: options.url,
      name: options.name,
      courseTitle: options.courseTitle,
    });

    return this.sendEmail({
      to: options.to,
      subject: `You're invited to co-teach ${options.courseTitle}`,
      html,
    });
  }

  /**
   * Send a certificate ready notification email
   * @param options Email options including recipient, user details, and certificate URL
   */
  async sendCertificateReadyEmail(options: {
    to: string;
    userName: string;
    courseTitle: string;
    certificateUrl: string;
  }) {
    const html = await this.emailTemplateService.renderCertificateReadyEmail({
      userName: options.userName,
      courseTitle: options.courseTitle,
      certificateUrl: options.certificateUrl,
    });

    return this.sendEmail({
      to: options.to,
      subject: `🎉 Your ${options.courseTitle} Certificate is Ready!`,
      html,
    });
  }

  /**
   * Send a course enrollment success email
   * @param options Email options including recipient, user details, and course information
   */
  async sendEnrollmentSuccessEmail(options: {
    to: string;
    userName: string;
    courseTitle: string;
    courseUrl: string;
  }) {
    try {
      const html =
        await this.emailTemplateService.renderCourseEnrollmentSuccessEmail({
          userName: options.userName,
          courseTitle: options.courseTitle,
          courseUrl: options.courseUrl,
        });

      return this.sendEmail({
        to: options.to,
        subject: `Welcome to ${options.courseTitle}!`,
        html,
      });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Send a payment failed email
   * @param options Email options including recipient, user details, payment and course information
   */
  async sendPaymentFailedEmail(options: {
    to: string;
    userName: string;
    courseTitle: string;
    amount: string;
    currency: string;
    failureReason: string;
    paymentUrl: string;
  }) {
    try {
      const html = await this.emailTemplateService.renderPaymentFailedEmail({
        userName: options.userName,
        courseTitle: options.courseTitle,
        amount: options.amount,
        currency: options.currency,
        failureReason:
          options.failureReason || 'Payment could not be processed',
        paymentUrl: options.paymentUrl,
      });

      return this.sendEmail({
        to: options.to,
        subject: `Payment Failed - Action Required for ${options.courseTitle}`,
        html,
      });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Send a refund initiated email
   * @param options Email options including recipient, user details, refund and course information
   */
  async sendRefundInitiatedEmail(options: {
    to: string;
    userName: string;
    courseTitle: string;
    amount: string;
    currency: string;
    refundId: string;
    reason: string;
  }) {
    try {
      const html = await this.emailTemplateService.renderRefundInitiatedEmail({
        userName: options.userName,
        courseTitle: options.courseTitle,
        amount: options.amount,
        currency: options.currency,
        refundId: options.refundId,
        reason: options.reason || 'Customer requested refund',
      });

      return this.sendEmail({
        to: options.to,
        subject: `Refund Initiated for ${options.courseTitle}`,
        html,
      });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Send a refund success email
   * @param options Email options including recipient, user details, refund and course information
   */
  async sendRefundSuccessEmail(options: {
    to: string;
    userName: string;
    courseTitle: string;
    amount: string;
    currency: string;
    refundId: string;
    processedDate: string;
    coursesUrl: string;
  }) {
    try {
      const html = await this.emailTemplateService.renderRefundSuccessEmail({
        userName: options.userName,
        courseTitle: options.courseTitle,
        amount: options.amount,
        currency: options.currency,
        refundId: options.refundId,
        processedDate: options.processedDate,
        coursesUrl: options.coursesUrl,
      });

      return this.sendEmail({
        to: options.to,
        subject: `Refund Processed for ${options.courseTitle}`,
        html,
      });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Send a refund failed email
   * @param options Email options including recipient, user details, refund and course information
   */
  async sendRefundFailedEmail(options: {
    to: string;
    userName: string;
    courseTitle: string;
    amount: string;
    currency: string;
    refundId: string;
    failureReason: string;
  }) {
    try {
      const html = await this.emailTemplateService.renderRefundFailedEmail({
        userName: options.userName,
        courseTitle: options.courseTitle,
        amount: options.amount,
        currency: options.currency,
        refundId: options.refundId,
        failureReason: options.failureReason || 'Unknown error',
      });

      return this.sendEmail({
        to: options.to,
        subject: `Important: Issue with Your Refund for ${options.courseTitle}`,
        html,
      });
    } catch (error) {
      throw error;
    }
  }
}
