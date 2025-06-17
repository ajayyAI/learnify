import { DynamicModule, Module } from '@nestjs/common';
import { createLoggerModule } from './logger.config';
import { AppLogger } from './logger.service';

const PinoLoggerModule = createLoggerModule({
  serviceName: process.env.SERVICE_NAME ?? 'LEARNIFY-API',
  environment: process.env.NODE_ENV ?? 'development',
  version: process.env.APP_VERSION ?? '1.0.0',
});

@Module({
  imports: [PinoLoggerModule],
  providers: [AppLogger],
  exports: [AppLogger, PinoLoggerModule],
})
// biome-ignore lint/complexity/noStaticOnlyClass: <explanation>
export class LoggerModule {
  /**
   * Creates a global logger module that can be imported in any module
   */
  static forRoot(): DynamicModule {
    return {
      module: LoggerModule,
      global: true,
    };
  }
}
