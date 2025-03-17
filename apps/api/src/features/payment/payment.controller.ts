import { CurrentUser, Public, Roles } from "@/core/decorators";
import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Query,
  type RawBodyRequest,
  Req,
  UnauthorizedException,
} from "@nestjs/common";
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { Payment, UserRole } from "@prisma/client";
import { Request } from "express";
import {
  CreatePaymentDto,
  PaymentQueryDto,
  UpdatePaymentStatusDto,
  VerifyPaymentDto,
} from "./dto";
import { PaymentService } from "./payment.service";

/**
 * Controller for handling payment operations
 */
@ApiTags("payments")
@Controller({ path: "payments", version: "1" })
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  /**
   * Initiate a new payment for a course
   */
  @Post()
  @ApiOperation({ summary: "Initiate a new payment for a course" })
  @ApiBody({ type: CreatePaymentDto })
  @ApiResponse({
    status: 201,
    description: "Payment initiated successfully",
  })
  @ApiResponse({ status: 400, description: "Invalid input data" })
  @ApiResponse({ status: 404, description: "Course not found" })
  @ApiResponse({
    status: 409,
    description: "User already enrolled with completed payment",
  })
  async initiatePayment(
    @Body() createPaymentData: CreatePaymentDto,
    @CurrentUser() user: { id: string; role: UserRole },
  ) {
    return await this.paymentService.initiatePayment(
      user.id,
      createPaymentData,
    );
  }

  /**
   * Verify a payment after Razorpay callback
   */
  @Post("verify")
  @ApiOperation({ summary: "Verify a payment after Razorpay callback" })
  @ApiBody({ type: VerifyPaymentDto })
  @ApiResponse({
    status: 200,
    description: "Payment verified successfully",
    schema: {
      type: "object",
      properties: { payment: { $ref: "#/components/schemas/Payment" } },
    },
  })
  @ApiResponse({
    status: 400,
    description: "Invalid signature or payment data",
  })
  @ApiResponse({ status: 404, description: "Payment not found" })
  async verifyPayment(
    @Body() verifyPaymentData: VerifyPaymentDto,
  ): Promise<Payment> {
    return await this.paymentService.verifyPayment(verifyPaymentData);
  }

  /**
   * Handle Razorpay webhook events
   */
  @Post("webhook")
  @Public()
  @ApiOperation({ summary: "Handle Razorpay webhook events" })
  @ApiResponse({ status: 200, description: "Webhook processed successfully" })
  @ApiResponse({
    status: 400,
    description: "Invalid webhook payload or signature",
  })
  async handleWebhook(
    @Headers("x-razorpay-signature") signature: string,
    @Req() request: RawBodyRequest<Request>,
  ): Promise<{ success: boolean; message: string }> {
    const rawBody = request.rawBody?.toString() || "";

    if (!signature) {
      return { success: false, message: "Missing signature header" };
    }

    return await this.paymentService.processWebhook(signature, rawBody);
  }

  /**
   * Get paginated list of payments with filters
   */
  @Get()
  @ApiOperation({ summary: "Get paginated list of payments with filters" })
  @ApiQuery({ type: PaymentQueryDto })
  @ApiResponse({
    status: 200,
    description: "List of payments",
    schema: {
      type: "object",
      properties: {
        data: {
          type: "array",
          items: { $ref: "#/components/schemas/Payment" },
        },
        meta: { $ref: "#/components/schemas/PaginationMeta" },
      },
    },
  })
  async getPayments(
    @Query() queryDto: PaymentQueryDto,
    @CurrentUser() user: { id: string; role: UserRole },
  ) {
    // If not admin, restrict to user's own payments
    if (user.role !== UserRole.ADMIN) {
      queryDto.userId = user.id;
    }

    return await this.paymentService.getPayments(queryDto);
  }

  /**
   * Get payment details by ID
   */
  @Get(":id")
  @ApiOperation({ summary: "Get payment details by ID" })
  @ApiParam({ name: "id", description: "Payment ID" })
  @ApiResponse({
    status: 200,
    description: "Payment details",
    schema: {
      type: "object",
      properties: { payment: { $ref: "#/components/schemas/Payment" } },
    },
  })
  @ApiResponse({ status: 404, description: "Payment not found" })
  async getPaymentById(
    @Param("id") id: string,
    @CurrentUser() user: { id: string; role: UserRole },
  ): Promise<Payment> {
    const payment = await this.paymentService.getPaymentById(id);

    // If not admin, check if payment belongs to the user
    if (user.role !== UserRole.ADMIN && payment.userId !== user.id) {
      throw new UnauthorizedException(
        "You do not have permission to access this payment",
      );
    }

    return payment;
  }

  /**
   * Update payment status (admin only)
   */
  @Patch(":id/status")
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Update payment status (admin only)" })
  @ApiParam({ name: "id", description: "Payment ID" })
  @ApiBody({ type: UpdatePaymentStatusDto })
  @ApiResponse({
    status: 200,
    description: "Payment status updated successfully",
    schema: {
      type: "object",
      properties: { payment: { $ref: "#/components/schemas/Payment" } },
    },
  })
  @ApiResponse({ status: 403, description: "Forbidden - admin only operation" })
  @ApiResponse({ status: 404, description: "Payment not found" })
  async updatePaymentStatus(
    @Param("id") id: string,
    @Body() updateStatusData: UpdatePaymentStatusDto,
  ): Promise<Payment> {
    return await this.paymentService.updatePaymentStatus(id, updateStatusData);
  }

  /**
   * Initiate a refund for a payment (admin only)
   */
  @Post(":id/refund")
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Initiate a refund for a payment (admin only)" })
  @ApiParam({ name: "id", description: "Payment ID" })
  @ApiQuery({
    name: "amount",
    required: false,
    description: "Refund amount (optional, defaults to full amount)",
  })
  @ApiQuery({
    name: "reason",
    required: false,
    description: "Reason for refund",
  })
  @ApiResponse({
    status: 200,
    description: "Refund initiated successfully",
    schema: {
      type: "object",
      properties: { payment: { $ref: "#/components/schemas/Payment" } },
    },
  })
  @ApiResponse({ status: 403, description: "Forbidden - admin only operation" })
  @ApiResponse({ status: 404, description: "Payment not found" })
  async initiateRefund(
    @Param("id") id: string,
    @Query("amount") amount?: number,
    @Query("reason") reason?: string,
  ): Promise<Payment> {
    return await this.paymentService.initiateRefund(id, amount, reason || "");
  }
}
