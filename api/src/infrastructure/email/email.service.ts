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
}
