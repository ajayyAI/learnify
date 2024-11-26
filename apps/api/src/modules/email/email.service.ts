import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { render } from "@react-email/render";
import { PinoLogger } from "nestjs-pino";
import {
  VerificationEmail,
  VerificationEmailProps,
} from "./templates/verification";

@Injectable()
export class EmailService {
  private readonly sesClient: SESClient;
  private readonly fromEmail: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly logger: PinoLogger,
  ) {
    this.sesClient = new SESClient({
      region: this.configService.get("AWS_REGION"),
      credentials: {
        accessKeyId: this.configService.get("AWS_ACCESS_KEY_ID"),
        secretAccessKey: this.configService.get("AWS_SECRET_ACCESS_KEY"),
      },
    });
    this.fromEmail = this.configService.get("AWS_SES_FROM_EMAIL");
  }

  private async sendEmail(to: string, subject: string, html: string) {
    const command = new SendEmailCommand({
      Source: this.fromEmail,
      Destination: {
        ToAddresses: [to],
      },
      Message: {
        Subject: {
          Data: subject,
          Charset: "UTF-8",
        },
        Body: {
          Html: {
            Data: html,
            Charset: "UTF-8",
          },
        },
      },
    });

    try {
      const result = await this.sesClient.send(command);
      return { success: true, messageId: result.MessageId };
    } catch (error) {
      this.logger.error({ error }, "Failed to send email");
      return { success: false, error: error.message };
    }
  }

  async sendVerificationEmail(email: string, token: string, userName?: string) {
    const verificationUrl = `${this.configService.get("APP_URL")}/verify-email?token=${token}`;

    const props: VerificationEmailProps = {
      verificationUrl,
      userName,
    };

    const emailHtml = await render(VerificationEmail(props));

    return this.sendEmail(email, "Verify your email address", emailHtml);
  }
}
