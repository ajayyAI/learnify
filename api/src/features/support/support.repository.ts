import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { ContactDto, FeedbackDto } from './dto';

/**
 * Repository for handling support-related database operations
 */
@Injectable()
export class SupportRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new contact message
   * @param data Contact message data
   * @returns Created contact message
   */
  async createContactMessage(data: ContactDto) {
    return await this.prisma.contactMessage.create({
      data: {
        name: data.name,
        email: data.email,
        message: data.message,
      },
    });
  }

  /**
   * Create a new feedback submission
   * @param data Feedback data
   * @returns Created feedback
   */
  async createFeedback(data: FeedbackDto) {
    // Only store essential metadata
    const metadata = data.metadata
      ? {
          url: data.metadata.url,
          timestamp: data.metadata.timestamp,
        }
      : undefined;

    return await this.prisma.feedback.create({
      data: {
        name: data.name,
        email: data.email,
        message: data.message,
        sentiment: data.sentiment,
        metadata: metadata,
      },
    });
  }

  /**
   * Get all contact messages with pagination
   * @param skip Number of records to skip
   * @param take Number of records to take
   * @returns Paginated list of contact messages
   */
  async getContactMessages(skip = 0, take = 10) {
    const [total, items] = await Promise.all([
      this.prisma.contactMessage.count(),
      this.prisma.contactMessage.findMany({
        skip,
        take,
        orderBy: {
          createdAt: 'desc',
        },
      }),
    ]);

    return {
      items,
      total,
      skip,
      take,
    };
  }

  /**
   * Get all feedback submissions with pagination
   * @param skip Number of records to skip
   * @param take Number of records to take
   * @returns Paginated list of feedback submissions
   */
  async getFeedbackSubmissions(skip = 0, take = 10) {
    const [total, items] = await Promise.all([
      this.prisma.feedback.count(),
      this.prisma.feedback.findMany({
        skip,
        take,
        orderBy: {
          createdAt: 'desc',
        },
      }),
    ]);

    return {
      items,
      total,
      skip,
      take,
    };
  }

  /**
   * Mark a contact message as read
   * @param id Contact message ID
   * @returns Updated contact message
   */
  async markContactMessageAsRead(id: string) {
    return await this.prisma.contactMessage.update({
      where: { id },
      data: { isRead: true },
    });
  }

  /**
   * Mark a feedback submission as read
   * @param id Feedback ID
   * @returns Updated feedback
   */
  async markFeedbackAsRead(id: string) {
    return await this.prisma.feedback.update({
      where: { id },
      data: { isRead: true },
    });
  }
}
