import { AppConfigService } from "@/core/config/config.service";
import { Injectable } from "@nestjs/common";
import { Resend } from "resend";

@Injectable()
export class EmailService extends Resend {
  constructor(configService: AppConfigService) {
    super(configService.get("RESEND_API_KEY"));
  }
}
