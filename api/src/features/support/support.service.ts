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
}
