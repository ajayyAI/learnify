import { AppConfigService } from '@/core/config/config.service';
import { Injectable } from '@nestjs/common';
import { Resend } from 'resend';
import {
  renderInstructorInviteEmail,
  renderMagicLinkEmail,
  renderPasswordResetEmail,
  renderVerificationEmail,
} from './templates/template-renderer';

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

  constructor(private configService: AppConfigService) {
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
    const html = await renderVerificationEmail({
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
    const html = await renderPasswordResetEmail({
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
    const html = await renderMagicLinkEmail({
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
    const html = await renderInstructorInviteEmail({
      url: options.url,
      name: options.name,
      courseTitle: options.courseTitle,
    });

    return this.sendEmail({
      to: options.to,
      subject: `You’re invited to co-teach ${options.courseTitle}`,
      html,
    });
  }
}
