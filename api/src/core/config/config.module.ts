import { Global, Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import { AppConfigService } from './config.service';
import { CorsConfigService } from './cors.config';
import { SecurityConfigService } from './security.config';
import { validationSchema } from './validation.schema';

@Global()
@Module({
  imports: [
    NestConfigModule.forRoot({
      isGlobal: true,
      validate: (config) => validationSchema.parse(config),
    }),
  ],
  providers: [AppConfigService, CorsConfigService, SecurityConfigService],
  exports: [AppConfigService, CorsConfigService, SecurityConfigService],
})
export class ConfigModule {}
