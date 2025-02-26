import type { Config } from "@/core/config/validation.schema";
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

@Injectable()
export class AppConfigService {
  constructor(private readonly configService: ConfigService<Config>) {}

  get<T extends keyof Config>(key: T): Config[T] {
    return this.configService.get(key);
  }
}
