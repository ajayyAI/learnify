import { SupportRepository } from '@/features/support/support.repository';
import { Injectable } from '@nestjs/common';

/**
 * Service encapsulating admin-only support operations.
 * Delegates persistence to SupportRepository.
 */
@Injectable()
export class SupportAdminService {
  constructor(private readonly supportRepository: SupportRepository) {}

  getContactMessages(skip = 0, take = 10) {
    return this.supportRepository.getContactMessages(skip, take);
  }

  getFeedbackSubmissions(skip = 0, take = 10) {
    return this.supportRepository.getFeedbackSubmissions(skip, take);
  }

  markContactMessageAsRead(id: string) {
    return this.supportRepository.markContactMessageAsRead(id);
  }

  markFeedbackAsRead(id: string) {
    return this.supportRepository.markFeedbackAsRead(id);
  }
}
