import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Module } from "@nestjs/common";
import { PaymentController } from "./payment.controller";
import { RazorpayProvider } from "./providers/razorpay.provider";
import { WebhookEventRepository } from "./repositories/webhook-event.repository";
import { PaymentLifecycleService } from "./services/payment-lifecycle.service";
import { RefundService } from "./services/refund.service";
import { WebhookHandlerService } from "./services/webhook-handler.service";
import { PriceCalculationHelper } from "./utils/price-calculation.helper";

/**
 * Module for handling payment operations
 * Implements best practices for payment processing with webhooks as source of truth
 */
@Module({
  controllers: [PaymentController],
  providers: [
    // Database
    PrismaService,

    // Core services
    PaymentLifecycleService,
    {
      provide: WebhookHandlerService,
      useClass: WebhookHandlerService,
    },

    // Refund services
    {
      provide: RefundService,
      useClass: RefundService,
    },

    // Payment providers
    RazorpayProvider,

    // Repositories
    WebhookEventRepository,

    // Utilities and helpers
    PriceCalculationHelper,
  ],
  exports: [PaymentLifecycleService, WebhookHandlerService, RefundService],
})
export class PaymentModule {}
