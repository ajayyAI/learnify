import { Module } from '@nestjs/common';
import {
  EmailTemplateService,
  TemplateRendererService,
} from './template-renderer';

/**
 * Module for managing email templates
 */
@Module({
  providers: [TemplateRendererService, EmailTemplateService],
  exports: [TemplateRendererService, EmailTemplateService],
})
export class EmailTemplatesModule {}
