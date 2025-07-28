import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

/**
 * Address schema for billing information (optional for paid courses)
 */
const BillingAddressSchema = z.object({
  name: z.string().min(1, { message: 'Name is required' }),
  line1: z.string().min(1, { message: 'Address line 1 is required' }),
  line2: z.string().optional(),
  city: z.string().min(1, { message: 'City is required' }),
  state: z.string().min(1, { message: 'State is required' }),
  postal_code: z.string().min(1, { message: 'Postal code is required' }),
  country: z.string().min(1, { message: 'Country is required' }),
  email: z.string().email({ message: 'Valid email is required' }),
  phone: z.string().optional(),
});

/**
 * Schema for enrolling in a course
 */
export const EnrollCourseSchema = z.object({
  description: z
    .string()
    .optional()
    .describe('Optional description for the enrollment/payment'),

  metadata: z
    .record(z.string())
    .optional()
    .describe('Additional metadata for the enrollment/payment'),

  billingAddress: BillingAddressSchema.optional().describe(
    'Billing address information (required for paid courses)',
  ),
});

export class EnrollCourseDto extends createZodDto(EnrollCourseSchema) {}
