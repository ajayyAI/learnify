import type { PaginationMeta } from '@/lib/api/types';

/**
 * Contact message entity from the database
 */
export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Feedback entity from the database
 */
export interface Feedback {
  id: string;
  name?: string;
  email: string;
  message: string;
  sentiment?: string;
  metadata?: {
    url?: string;
    timestamp?: string;
  };
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Query parameters for support-related API calls
 */
export interface SupportQueryParams {
  readonly skip?: number;
  readonly take?: number;
  readonly orderByField?: 'createdAt' | 'updatedAt' | 'name' | 'email';
  readonly orderByDirection?: 'asc' | 'desc';
  readonly isRead?: boolean;
  readonly [key: string]: string | number | boolean | undefined;
}

/**
 * API response structure for contact messages
 */
export interface ContactMessagesResponse {
  items: ContactMessage[];
  pagination: PaginationMeta;
}

/**
 * API response structure for feedback
 */
export interface FeedbackResponse {
  items: Feedback[];
  pagination: PaginationMeta;
}

/**
 * Raw API response from the backend (needs transformation)
 */
export interface RawSupportApiResponse<T> {
  items: T[];
  total: number;
  skip: number;
  take: number;
}
