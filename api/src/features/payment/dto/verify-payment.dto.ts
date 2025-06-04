import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

/**
 * DTO for verifying a Razorpay payment after callback
 */
/**
 * Schema for verifying a Razorpay payment
 */
export const VerifyPaymentSchema = z.object({
  razorpayOrderId: z
    .string()
    .trim()
    .min(1, { message: 'Razorpay order ID is required' })
    .regex(/^order_[a-zA-Z0-9]+$/, {
      message: 'Invalid Razorpay order ID format',
    })
    .describe('Order ID from Razorpay'),

  razorpayPaymentId: z
    .string()
    .trim()
    .min(1, { message: 'Razorpay payment ID is required' })
    .regex(/^pay_[a-zA-Z0-9]+$/, {
      message: 'Invalid Razorpay payment ID format',
    })
    .describe('Payment ID from Razorpay'),

  razorpaySignature: z
    .string()
    .trim()
    .min(1, { message: 'Razorpay signature is required' })
    .describe('Signature from Razorpay for verification'),
});

/**
 * DTO for verifying a Razorpay payment
 */
export class VerifyPaymentDto extends createZodDto(VerifyPaymentSchema) {
  /**
   * Creates verification parameters for Razorpay signature check
   * @returns Object with orderId, paymentId, and signature
   */
  getVerificationParams(): {
    orderId: string;
    paymentId: string;
    signature: string;
  } {
    return {
      orderId: this.razorpayOrderId,
      paymentId: this.razorpayPaymentId,
      signature: this.razorpaySignature,
    };
  }
}
