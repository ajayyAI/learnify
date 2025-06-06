import { getErrorMessage, getErrorStack } from '@/core/utils';
import { EmailService } from '@/infrastructure/email/email.service';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
  ) {}

  /**
   * Sends a notification to a user when their certificate is ready
   * @param userId The ID of the user to notify
   * @param certificateId The ID of the certificate that is ready
   * @param data Additional data for the notification
   */
  async sendCertificateReadyNotification(
    userId: string,
    certificateId: string,
    data: {
      userName: string;
      courseTitle: string;
      certificateUrl: string;
    },
  ): Promise<void> {
    try {
      this.logger.log(
        `Sending certificate ready notification to user ${userId} for certificate ${certificateId}`,
      );

      // Get user email
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { email: true, name: true },
      });

      if (!user?.email) {
        this.logger.warn(
          `User ${userId} not found or has no email. Cannot send notification.`,
        );
        return;
      }

      // For now, we'll just send an email notification
      // In a more complete implementation, you might also want to:
      // 1. Store the notification in a database
      // 2. Send push notifications
      // 3. Send in-app notifications

      // Send email notification
      await this.emailService.sendEmail({
        to: user.email,
        subject: `Your Certificate for ${data.courseTitle} is Ready!`,
        html: `
          <h1>Congratulations, ${data.userName}!</h1>
          <p>Your certificate for completing <strong>${data.courseTitle}</strong> is now ready.</p>
          <p>You can view and download your certificate at: <a href="${data.certificateUrl}">${data.certificateUrl}</a></p>
          <p>Thank you for learning with us!</p>
        `,
      });

      this.logger.log(`Certificate ready notification sent to ${user.email}`);
    } catch (error) {
      this.logger.error(
        `Failed to send certificate ready notification to user ${userId}: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      // We don't throw the error here to prevent it from affecting the certificate creation process
    }
  }
}
