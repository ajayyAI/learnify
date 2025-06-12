import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Logger } from '@nestjs/common';
import * as handlebars from 'handlebars';

/**
 * Handlebars template renderer for email templates
 */
export class TemplateRenderer {
  private readonly templatesDir: string;
  private readonly baseUrl: string;
  private compiledTemplates: Map<string, handlebars.TemplateDelegate> =
    new Map();
  private partialsRegistered = false;
  private readonly logger = new Logger(TemplateRenderer.name);

  constructor() {
    this.templatesDir = join(__dirname, 'hbs');
    this.baseUrl = process.env.BACKEND_URL || 'https://learnify.io';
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

// Create a singleton instance
const templateRenderer = new TemplateRenderer();

/**
 * Render the verification email template
 */
export async function renderVerificationEmail(props: {
  url: string;
  name?: string;
}): Promise<string> {
  return await templateRenderer.render('verify-email', props);
}

/**
 * Render the password reset email template
 */
export async function renderPasswordResetEmail(props: {
  url: string;
  name?: string;
}): Promise<string> {
  return await templateRenderer.render('reset-password', props);
}

/**
 * Render the magic link email template
 */
export async function renderMagicLinkEmail(props: {
  url: string;
  name?: string;
}): Promise<string> {
  return await templateRenderer.render('magic-link', props);
}

/**
 * Render the instructor invite email template
 */
export async function renderInstructorInviteEmail(props: {
  url: string;
  name?: string;
  courseTitle: string;
}): Promise<string> {
  return await templateRenderer.render('instructor-invite', props);
}
