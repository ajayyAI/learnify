import { AdminOnly, CurrentUser, Roles } from '@/core/decorators';
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { WebhookCleanupService } from '../services/webhook-cleanup.service';

/**
 * Request DTO for manual webhook cleanup
 */
class ManualCleanupRequestDto {
  /**
   * Number of days to retain successfully processed webhook events
   * @example 30
   */
  readonly successfulRetentionDays?: number;

  /**
   * Number of days to retain failed webhook events
   * @example 90
   */
  readonly failedRetentionDays?: number;

  /**
   * Number of days to retain pending webhook events
   * @example 7
   */
  readonly pendingRetentionDays?: number;
}

/**
 * Response DTO for manual webhook cleanup
 */
class ManualCleanupResponseDto {
  /**
   * Number of webhook events deleted
   * @example 150
   */
  readonly deletedCount: number = 0;
}

/**
 * Controller for webhook cleanup operations
 */
@ApiTags('Admin - Webhooks')
@AdminOnly()
@Controller({
  path: 'admin/webhooks',
  version: '1',
})
export class WebhookCleanupController {
  private readonly logger = new Logger(WebhookCleanupController.name);

  constructor(private readonly webhookCleanupService: WebhookCleanupService) {}

  /**
   * Manually trigger webhook event cleanup
   * This endpoint is protected and only accessible to admin users
   */
  @Post('cleanup')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Manually trigger webhook event cleanup' })
  @ApiBody({ type: ManualCleanupRequestDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Cleanup completed successfully',
    type: ManualCleanupResponseDto,
  })
  async manualCleanup(
    @Body() request: ManualCleanupRequestDto,
    @CurrentUser('email') userEmail: string,
  ): Promise<ManualCleanupResponseDto> {
    this.logger.log(`Manual webhook cleanup triggered by user: ${userEmail}`);

    return await this.webhookCleanupService.manualCleanup(
      request.successfulRetentionDays,
      request.failedRetentionDays,
      request.pendingRetentionDays,
    );
  }
}
