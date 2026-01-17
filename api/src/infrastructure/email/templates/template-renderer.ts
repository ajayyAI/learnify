import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { AppConfigService } from '@/core/config/config.service';
import { Injectable, Logger } from '@nestjs/common';
import * as handlebars from 'handlebars';

/**
 * Handlebars template renderer for email templates
 */
@Injectable()
export class TemplateRendererService {
  private readonly templatesDir: string;
  private readonly baseUrl: string;
  private compiledTemplates: Map<string, handlebars.TemplateDelegate> =
    new Map();
  private partialsRegistered = false;
  private readonly logger = new Logger(TemplateRendererService.name);

  constructor(private readonly configService: AppConfigService) {
    this.templatesDir = join(__dirname, 'hbs');
    this.baseUrl =
      this.configService.get('FRONTEND_URL') || process.env.FRONTEND_URL || 'http://localhost:3000';
  }

  /**
   * Initialize the template renderer by registering partials
   */
  async initialize(): Promise<void> {
    if (this.partialsRegistered) {
      return;
    }

    try {
      // Register the base template as a partial
      const baseTemplatePath = join(this.templatesDir, 'base-template.hbs');

      if (!existsSync(baseTemplatePath)) {
        throw new Error(`Base template not found at ${baseTemplatePath}`);
      }

      const baseTemplateContent = await readFile(baseTemplatePath, 'utf-8');
      handlebars.registerPartial('base-template', baseTemplateContent);

      // Register helper for current year
      handlebars.registerHelper('currentYear', () => new Date().getFullYear());

      // Register concat helper
      handlebars.registerHelper('concat', (...args) => {
        // Remove the last argument which is the handlebars options object
        const _options = args.pop();
        // Join all the arguments
        return args.join('');
      });

      this.partialsRegistered = true;
      this.logger.log('Handlebars templates initialized successfully');
    } catch (error) {
      this.logger.error(
        `Failed to initialize Handlebars templates: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Render a template with the given data
   * @param templateName Name of the template file without extension
   * @param data Data to pass to the template
   * @returns Rendered HTML string
   */
  async render(
    templateName: string,
    data: Record<string, unknown> = {},
  ): Promise<string> {
    try {
      await this.initialize();

      let template = this.compiledTemplates.get(templateName);
      if (!template) {
        const templatePath = join(this.templatesDir, `${templateName}.hbs`);

        if (!existsSync(templatePath)) {
          throw new Error(
            `Template '${templateName}' not found at ${templatePath}`,
          );
        }

        const templateContent = await readFile(templatePath, 'utf-8');
        template = handlebars.compile(templateContent);
        this.compiledTemplates.set(templateName, template);
        this.logger.debug(`Compiled template: ${templateName}`);
      }

      // Add baseUrl to all template data
      const templateData = {
        ...data,
        baseUrl: this.baseUrl,
      };

      return template(templateData);
    } catch (error) {
      this.logger.error(
        `Failed to render template '${templateName}': ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}

/**
 * Template rendering methods for different email types
 */
@Injectable()
export class EmailTemplateService {
  constructor(private readonly templateRenderer: TemplateRendererService) {}

  /**
   * Render the verification email template
   */
  async renderVerificationEmail(props: {
    url: string;
    name?: string;
  }): Promise<string> {
    return await this.templateRenderer.render('verify-email', props);
  }

  /**
   * Render the password reset email template
   */
  async renderPasswordResetEmail(props: {
    url: string;
    name?: string;
  }): Promise<string> {
    return await this.templateRenderer.render('reset-password', props);
  }

  /**
   * Render the magic link email template
   */
  async renderMagicLinkEmail(props: {
    url: string;
    name?: string;
  }): Promise<string> {
    return await this.templateRenderer.render('magic-link', props);
  }

  /**
   * Render the instructor invite email template
   */
  async renderInstructorInviteEmail(props: {
    url: string;
    name?: string;
    courseTitle: string;
  }): Promise<string> {
    return await this.templateRenderer.render('instructor-invite', props);
  }

  /**
   * Render the certificate ready email template
   */
  async renderCertificateReadyEmail(props: {
    userName: string;
    courseTitle: string;
    certificateUrl: string;
  }): Promise<string> {
    return await this.templateRenderer.render('certificate-ready', {
      ...props,
      currentYear: new Date().getFullYear(),
    });
  }

  /**
   * Render the course enrollment success email template
   */
  async renderCourseEnrollmentSuccessEmail(props: {
    userName: string;
    courseTitle: string;
    courseUrl: string;
  }): Promise<string> {
    return await this.templateRenderer.render('course-enrollment-success', {
      ...props,
      currentYear: new Date().getFullYear(),
    });
  }

  /**
   * Render the payment failed email template
   */
  async renderPaymentFailedEmail(props: {
    userName: string;
    courseTitle: string;
    amount: string;
    currency: string;
    failureReason: string;
    paymentUrl: string;
  }): Promise<string> {
    return await this.templateRenderer.render('payment-failed', props);
  }

  /**
   * Render the refund initiated email template
   */
  async renderRefundInitiatedEmail(props: {
    userName: string;
    courseTitle: string;
    amount: string;
    currency: string;
    refundId: string;
    reason: string;
  }): Promise<string> {
    return await this.templateRenderer.render('refund-initiated', props);
  }

  /**
   * Render the refund success email template
   */
  async renderRefundSuccessEmail(props: {
    userName: string;
    courseTitle: string;
    amount: string;
    currency: string;
    refundId: string;
    processedDate: string;
    coursesUrl: string;
  }): Promise<string> {
    return await this.templateRenderer.render('refund-success', props);
  }

  /**
   * Render the refund failed email template
   */
  async renderRefundFailedEmail(props: {
    userName: string;
    courseTitle: string;
    amount: string;
    currency: string;
    refundId: string;
    failureReason: string;
  }): Promise<string> {
    return await this.templateRenderer.render('refund-failed', props);
  }
}
