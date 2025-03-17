import { createZodDto } from "nestjs-zod";
import { z } from "zod";

/**
 * Address schema for billing information
 */
const BillingAddressSchema = z.object({
  name: z.string().min(1, { message: "Name is required" }),
  line1: z.string().min(1, { message: "Address line 1 is required" }),
  line2: z.string().optional(),
  city: z.string().min(1, { message: "City is required" }),
  state: z.string().min(1, { message: "State is required" }),
  postal_code: z.string().min(1, { message: "Postal code is required" }),
  country: z.string().min(1, { message: "Country is required" }),
  email: z.string().email({ message: "Valid email is required" }),
  phone: z.string().optional(),
});

/**
 * Schema for creating a new payment
 */
export const CreatePaymentSchema = z.object({
  courseId: z
    .string()
    .trim()
    .min(1, { message: "Course ID is required" })
    .describe("ID of the course being purchased"),

  description: z
    .string()
    .optional()
    .describe("Optional description for the payment"),

  metadata: z
    .record(z.string())
    .optional()
    .describe("Additional metadata for the payment"),

  billingAddress: BillingAddressSchema.optional().describe(
    "Billing address information",
  ),
});

/**
 * DTO for creating a new payment
 */
export class CreatePaymentDto extends createZodDto(CreatePaymentSchema) {
  readonly courseId: string;
  readonly description?: string;
  readonly metadata?: Record<string, string>;
  readonly billingAddress?: {
    name: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postal_code: string;
    country: string;
    email: string;
    phone?: string;
  };
}
