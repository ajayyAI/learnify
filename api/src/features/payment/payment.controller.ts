import { CurrentUser, Public, Roles } from '@/core/decorators';
import type { RawBodyRequest } from '@/core/middlewares';
import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  Logger,
  Param,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Payment, PaymentProvider, UserRole } from '@prisma/client';
import { WEBHOOK_HEADERS } from './constants';
import { CreatePaymentDto, VerifyPaymentDto } from './dto';
import { CreateRefundDto } from './dto/create-refund.dto';
import { PaymentMetadata } from './interfaces';
import { PaymentLifecycleService } from './services/payment-lifecycle.service';
import { RefundService } from './services/refund.service';
import { WebhookHandlerService } from './services/webhook-handler.service';

/**
 * Controller for handling payment operations
 * Implements best practices for payment processing with webhooks
 */
@ApiTags('payments')
@Controller({ path: 'payments', version: '1' })
export class PaymentController {
  private readonly logger = new Logger(PaymentController.name);
  constructor(
    private readonly paymentLifecycleService: PaymentLifecycleService,
    private readonly webhookHandlerService: WebhookHandlerService,
    private readonly refundService: RefundService,
  ) {}

  /**
   * Initiate a new payment for a course
   */
  @Post()
  @Roles(
    UserRole.STUDENT,
    UserRole.ADMIN,
    UserRole.INSTRUCTOR,
    UserRole.SUPPORT,
  )
  @ApiOperation({ summary: 'Initiate a new payment for a course' })
  @ApiBody({ type: CreatePaymentDto })
  @ApiResponse({
    status: 201,
    description: 'Payment initiated successfully',
  })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 404, description: 'Course not found' })
  @ApiResponse({
    status: 409,
    description: 'User already enrolled with completed payment',
  })
  async initiatePayment(
    @Body() createPaymentData: CreatePaymentDto,
    @CurrentUser() user: { id: string; role: UserRole },
  ) {
    return await this.paymentLifecycleService.initiatePayment(
      user.id,
      createPaymentData,
    );
  }

  /**
   * Verify a payment after client-side callback
   * This only marks the payment as client-verified
   * Actual payment status update happens via webhooks
   */
  @Post('verify')
  @Roles(
    UserRole.STUDENT,
    UserRole.ADMIN,
    UserRole.INSTRUCTOR,
    UserRole.SUPPORT,
  )
  @ApiOperation({
    summary:
      'Verify a payment after client-side callback (preliminary verification only)',
  })
  @ApiBody({ type: VerifyPaymentDto })
  @ApiResponse({
    status: 200,
    description: 'Payment verification received, awaiting webhook confirmation',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid payment verification data',
  })
  async verifyPayment(@Body() verifyPaymentData: VerifyPaymentDto) {
    const payment =
      await this.paymentLifecycleService.verifyPayment(verifyPaymentData);

    // Return only essential fields needed by the client
    return {
      id: payment.id,
      status: payment.status,
      providerPaymentId: payment.providerPaymentId,
      clientVerified:
        (payment.metadata as PaymentMetadata)?.clientVerified === true,
      webhookProcessed:
        (payment.metadata as PaymentMetadata)?.webhookProcessed === true,
    };
  }

  /**
   * Handle payment provider webhook events
   * This is the source of truth for payment status updates
   */
  @Post('webhook')
  @Public()
  @ApiOperation({ summary: 'Handle payment provider webhook events' })
  @ApiResponse({ status: 200, description: 'Webhook processed successfully' })
  @ApiResponse({
    status: 200,
    description: 'Webhook already processed (idempotent)',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid webhook payload or signature',
  })
  @ApiResponse({
    status: 500,
    description: 'Error processing webhook',
  })
  async handleWebhook(
    @Headers(WEBHOOK_HEADERS.SIGNATURE) signature: string,
    @Req() request: RawBodyRequest,
  ) {
    if (!request.rawBodyBuffer) {
      throw new BadRequestException(
        'Raw body is required for webhook processing',
      );
    }

    if (!signature) {
      throw new UnauthorizedException('Missing signature header');
    }

    if (request.rawBodyBuffer.length === 0) {
      throw new BadRequestException('Empty webhook payload');
    }

    const payload = request.rawBody;

    try {
      return await this.webhookHandlerService.processWebhook(
        signature,
        payload,
        PaymentProvider.RAZORPAY,
      );
    } catch (error) {
      this.logger.error('Webhook processing failed', {
        error: error.message,
        signature: `${signature.substring(0, 20)}...`,
        payloadSize: request.rawBodyBuffer.length,
      });
      throw error;
    }
  }

  /**
   * Get payment status by ID
   * This endpoint is polled by the client to check payment status
   */
  @Get(':id/status')
  @Roles(
    UserRole.STUDENT,
    UserRole.ADMIN,
    UserRole.INSTRUCTOR,
    UserRole.SUPPORT,
  )
  @ApiOperation({ summary: 'Get payment status by ID' })
  @ApiParam({ name: 'id', description: 'Payment ID' })
  @ApiResponse({
    status: 200,
    description: 'Payment status details',
  })
  @ApiResponse({ status: 404, description: 'Payment not found' })
  async getPaymentStatus(
    @Param('id') id: string,
    @CurrentUser() user: { id: string; role: UserRole },
  ) {
    try {
      // Get payment status from service
      const status = await this.paymentLifecycleService.getPaymentStatus(id);

      // Check user permissions
      if (user.role !== UserRole.ADMIN && status.userId !== user.id) {
        throw new UnauthorizedException(
          'You do not have permission to access this payment',
        );
      }

      return status;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get payment by provider order ID
   */
  @Get('admin/by-order/:orderId')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get payment by provider order ID (admin only)' })
  @ApiParam({ name: 'orderId', description: 'Provider order ID' })
  @ApiResponse({
    status: 200,
    description: 'Payment details',
  })
  @ApiResponse({ status: 404, description: 'Payment not found' })
  async getPaymentByOrderId(
    @Param('orderId') orderId: string,
  ): Promise<Payment> {
    return await this.paymentLifecycleService.getPaymentByOrderId(orderId);
  }

  /**
   * Get payment by provider payment ID
   */
  @Get('admin/by-payment/:paymentId')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get payment by provider payment ID (admin only)' })
  @ApiParam({ name: 'paymentId', description: 'Provider payment ID' })
  @ApiResponse({
    status: 200,
    description: 'Payment details',
  })
  @ApiResponse({ status: 404, description: 'Payment not found' })
  async getPaymentByProviderPaymentId(
    @Param('paymentId') paymentId: string,
  ): Promise<Payment> {
    return await this.paymentLifecycleService.getPaymentByProviderPaymentId(
      paymentId,
    );
  }

  /**
   * Initiate a refund for a payment
   * @param paymentId Payment ID
   * @param createRefundDto Refund details
   * @returns Refund details
   */
  @Post('admin/refund/:paymentId')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Initiate a refund for a payment' })
  @ApiParam({ name: 'paymentId', description: 'Payment ID' })
  @ApiResponse({
    status: 200,
    description: 'Refund initiated successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 404, description: 'Payment not found' })
  async initiateRefund(
    @Param('paymentId') paymentId: string,
    @Body() createRefundDto: CreateRefundDto,
    @CurrentUser() user: { id: string; role: UserRole },
  ) {
    // Only admins can initiate refunds
    if (user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only admins can initiate refunds');
    }

    return await this.refundService.initiateRefund(paymentId, createRefundDto);
  }
}
