import { Module } from '@nestjs/common';
import { TemplateRenderer } from './template-renderer';

/**
 * Module for managing email templates
 */
@Module({
  providers: [
    {
      provide: TemplateRenderer,
      useFactory: () => new TemplateRenderer(),
    },
  ],
  exports: [TemplateRenderer],
})
export class EmailTemplatesModule {}
