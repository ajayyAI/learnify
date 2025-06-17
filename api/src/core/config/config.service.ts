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

  /**
   * Retrieve a numeric configuration value.
   */
  getNumber<T extends keyof Config>(key: T, defaultValue?: number): number {
    const raw = this.configService.get<Config[T]>(key);
    if (raw === undefined) {
      if (defaultValue !== undefined) return defaultValue;
      throw new Error(`Configuration key '${String(key)}' not found`);
    }
    return Number(raw);
  }

  /**
   * Retrieve a comma-separated string config as string[]
   */
  getStringArray<T extends keyof Config>(
    key: T,
    separator = ',',
    defaultValue: string[] = [],
  ): string[] {
    const raw = this.configService.get<Config[T]>(key);
    if (raw === undefined) return defaultValue;
    if (typeof raw !== 'string') return defaultValue;
    return raw
      .split(separator)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  // Convenience environment helpers
  isProd(): boolean {
    return this.get('NODE_ENV') === 'production';
  }

  isDev(): boolean {
    return this.get('NODE_ENV') === 'development';
  }

  isTest(): boolean {
    return this.get('NODE_ENV') === 'test';
  }
}
