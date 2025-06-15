import { Injectable, Logger } from '@nestjs/common';
import { ContactDto } from './dto/contact.dto';
import { FeedbackDto } from './dto/feedback.dto';
import { SupportRepository } from './support.repository';

/**
 * Service for handling support-related operations
 */
@Injectable()
export class SupportService {
  private readonly logger = new Logger(SupportService.name);

  constructor(private readonly supportRepository: SupportRepository) {}

  /**
   * Submit a contact form message
   * @param data Contact form data
   * @returns Created contact message
   */
  async submitContactForm(data: ContactDto) {
    this.logger.log(`New contact form submission from ${data.email}`);
    return await this.supportRepository.createContactMessage(data);
  }

  /**
   * Submit feedback
   * @param data Feedback form data
   * @returns Created feedback
   */
  async submitFeedback(data: FeedbackDto) {
    this.logger.log(`New feedback submission from ${data.email}`);
    return await this.supportRepository.createFeedback(data);
  }

  /**
   * Get all contact messages with pagination
   * @param skip Number of records to skip
   * @param take Number of records to take
   * @returns Paginated list of contact messages
   */
  async getContactMessages(skip?: number, take?: number) {
    return await this.supportRepository.getContactMessages(skip, take);
  }

  /**
   * Get all feedback submissions with pagination
   * @param skip Number of records to skip
   * @param take Number of records to take
   * @returns Paginated list of feedback submissions
   */
  async getFeedbackSubmissions(skip?: number, take?: number) {
    return await this.supportRepository.getFeedbackSubmissions(skip, take);
  }

  /**
   * Mark a contact message as read
   * @param id Contact message ID
   * @returns Updated contact message
   */
  async markContactMessageAsRead(id: string) {
    return await this.supportRepository.markContactMessageAsRead(id);
  }

  /**
   * Mark a feedback submission as read
   * @param id Feedback ID
   * @returns Updated feedback
   */
  async markFeedbackAsRead(id: string) {
    return await this.supportRepository.markFeedbackAsRead(id);
  }
}
