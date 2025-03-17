import { Injectable, Logger } from "@nestjs/common";
import { Payment, PaymentStatus, Prisma } from "@prisma/client";
import {
  MAX_PAYMENT_AMOUNT,
  MAX_REFUND_AGE_DAYS,
  MAX_WEBHOOK_EVENT_AGE_HOURS,
  MIN_REFUND_AMOUNT,
} from "../constants/payment-constants";

/**
 * Helper service for payment validation logic with proper Decimal support
 */
@Injectable()
export class PaymentValidationHelper {
  private readonly logger = new Logger(PaymentValidationHelper.name);

  /**
   * Validate if a payment amount is valid
   * @param amount Payment amount (either as Decimal or number)
   * @returns Boolean indicating if amount is valid
   */
  isValidAmount(amount: Prisma.Decimal | number): boolean {
    // Convert to Decimal if it's a number
    const decimalAmount =
      amount instanceof Prisma.Decimal ? amount : new Prisma.Decimal(amount);

    // Amount must be positive
    if (decimalAmount.lte(new Prisma.Decimal(0))) {
      this.logger.warn(
        `Invalid payment amount: ${decimalAmount.toString()} (must be positive)`,
      );
      return false;
    }

    // Amount must not exceed maximum threshold
    const maxAmount = new Prisma.Decimal(MAX_PAYMENT_AMOUNT);
    if (decimalAmount.gt(maxAmount)) {
      this.logger.warn(
        `Suspicious payment amount: ${decimalAmount.toString()} (exceeds maximum threshold of ${maxAmount.toString()})`,
      );
      return false;
    }

    return true;
  }

  /**
   * Check if a payment can be refunded
   * @param payment Payment to check
   * @returns Boolean indicating if refund is possible
   */
  canBeRefunded(payment: Payment): boolean {
    // Payment must be completed to be refunded
    if (!this.hasPaymentStatus(payment, "COMPLETED")) {
      this.logger.warn(
        `Cannot refund payment ${payment.id} with status ${payment.status}`,
      );
      return false;
    }

    // Check if payment has already been refunded (full or partial)
    if (this.hasPaymentStatus(payment, ["REFUNDED", "PARTIALLY_REFUNDED"])) {
      this.logger.warn(
        `Payment ${payment.id} has already been refunded (${payment.status})`,
      );
      return false;
    }

    // Check if the payment was completed within a reasonable timeframe
    if (payment.completedAt) {
      const maxAgeDaysAgo = new Date();
      maxAgeDaysAgo.setDate(maxAgeDaysAgo.getDate() - MAX_REFUND_AGE_DAYS);

      if (payment.completedAt < maxAgeDaysAgo) {
        this.logger.warn(
          `Payment ${payment.id} is too old to be refunded (older than ${MAX_REFUND_AGE_DAYS} days)`,
        );
        return false;
      }
    }

    return true;
  }

  /**
   * Validate partial refund amount
   * @param payment Payment to refund
   * @param refundAmount Amount to refund (either as Decimal or number)
   * @returns Boolean indicating if refund amount is valid
   */
  isValidRefundAmount(
    payment: Payment,
    refundAmount: Prisma.Decimal | number,
  ): boolean {
    // Convert to Decimal if it's a number
    const decimalRefundAmount =
      refundAmount instanceof Prisma.Decimal
        ? refundAmount
        : new Prisma.Decimal(refundAmount);

    // Get payment amount as Decimal
    const paymentAmount = payment.amount;

    // Cannot refund more than the original payment amount
    if (decimalRefundAmount.gt(paymentAmount)) {
      this.logger.warn(
        `Invalid refund amount ${decimalRefundAmount.toString()} for payment ${payment.id} (exceeds original amount ${paymentAmount.toString()})`,
      );
      return false;
    }

    // Cannot refund less than minimum amount
    const minRefundAmount = new Prisma.Decimal(MIN_REFUND_AMOUNT);
    if (decimalRefundAmount.lt(minRefundAmount)) {
      this.logger.warn(
        `Invalid refund amount ${decimalRefundAmount.toString()} for payment ${payment.id} (below minimum threshold of ${minRefundAmount.toString()})`,
      );
      return false;
    }

    // Check if we've already refunded some of this payment
    if (
      payment.refundedAmount &&
      !payment.refundedAmount.equals(new Prisma.Decimal(0))
    ) {
      const remainingAmount = paymentAmount.sub(payment.refundedAmount);

      if (decimalRefundAmount.gt(remainingAmount)) {
        this.logger.warn(
          `Invalid refund amount ${decimalRefundAmount.toString()} for payment ${payment.id} (exceeds remaining amount ${remainingAmount.toString()})`,
        );
        return false;
      }
    }

    return true;
  }

  /**
   * Check if a webhook event should be processed based on its timestamp
   * @param eventTimestamp Event timestamp in seconds since epoch
   * @param maxAgeHours Maximum age in hours for valid events
   * @returns Boolean indicating if event should be processed
   */
  isWebhookEventValid(
    eventTimestamp: number,
    maxAgeHours = MAX_WEBHOOK_EVENT_AGE_HOURS,
  ): boolean {
    if (!eventTimestamp) {
      this.logger.warn("Invalid webhook event: Missing timestamp");
      return false;
    }

    const eventTimeMs = eventTimestamp * 1000; // Convert seconds to milliseconds
    const currentTimeMs = Date.now();
    const maxAgeMs = maxAgeHours * 60 * 60 * 1000;

    // Event timestamp should not be in the future
    if (eventTimeMs > currentTimeMs) {
      this.logger.warn(
        `Invalid webhook event: Timestamp is in the future (${new Date(eventTimeMs).toISOString()})`,
      );
      return false;
    }

    // Event should not be too old
    if (currentTimeMs - eventTimeMs > maxAgeMs) {
      this.logger.warn(
        `Stale webhook event: Timestamp ${new Date(eventTimeMs).toISOString()} is older than ${maxAgeHours} hours`,
      );
      return false;
    }

    return true;
  }

  /**
   * Utility method to check payment status in a type-safe way
   * @param payment Payment to check
   * @param statusOrStatuses Single status or array of statuses to check against
   * @returns Boolean indicating if payment has one of the specified statuses
   */
  private hasPaymentStatus(
    payment: Payment,
    statusOrStatuses: PaymentStatus | PaymentStatus[],
  ): boolean {
    // Handle array of statuses
    if (Array.isArray(statusOrStatuses)) {
      return statusOrStatuses.includes(payment.status as PaymentStatus);
    }
    // Handle single status
    return payment.status === statusOrStatuses;
  }
}
