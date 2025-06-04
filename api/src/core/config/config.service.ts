import type { Config } from '@/core/config/validation.schema';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AppConfigService {
  private readonly logger = new Logger(AppConfigService.name);

  constructor(private readonly configService: ConfigService<Config>) {}

  get<T extends keyof Config, D = Config[T]>(
    key: T,
    defaultValue?: D,
  ): Config[T] | D {
    const value = this.configService.get<Config[T]>(key);

    if (value === undefined && defaultValue !== undefined) {
      this.logger.debug(
        `Configuration key '${String(key)}' not found, using default value`,
      );
      return defaultValue;
    }

    return value as NonNullable<Config[T]>;
  }

  getRequired<T extends keyof Config>(key: T): Config[T] {
    const value = this.configService.get<Config[T]>(key);

    if (value === undefined) {
      throw new Error(`Required configuration key '${String(key)}' not found`);
    }

    return value;
  }

  getBoolean<T extends keyof Config>(key: T, defaultValue?: boolean): boolean {
    const value = this.configService.get<Config[T]>(key);

    if (value === undefined && defaultValue !== undefined) {
      return defaultValue;
    }

    return Boolean(value);
  }
}
