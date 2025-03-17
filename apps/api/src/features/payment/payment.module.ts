import { Module } from "@nestjs/common";
import { PaymentController } from "./payment.controller";
import { PaymentService } from "./payment.service";
import { PaymentManagementService } from "./services/payment-management.service";
import { PaymentOperationsService } from "./services/payment-operations.service";
import { PaymentRefundService } from "./services/payment-refund.service";
import { PaymentWebhookService } from "./services/payment-webhook.service";
import { RazorpayService } from "./services/razorpay.service";
import { PaymentValidationHelper } from "./utils/payment-validation.helper";
import { PriceCalculationHelper } from "./utils/price-calculation.helper";

/**
 * Module for handling payment operations
 */
@Module({
  controllers: [PaymentController],
  providers: [
    // Main facade service
    PaymentService,

    // Specialized services
    PaymentOperationsService,
    PaymentManagementService,
    PaymentRefundService,
    PaymentWebhookService,

    // Utilities and helpers
    RazorpayService,
    PriceCalculationHelper,
    PaymentValidationHelper,
  ],
  exports: [PaymentService],
})
export class PaymentModule {}
