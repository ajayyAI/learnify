import { AdminOnly } from '@/core/decorators';
import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Query,
} from '@nestjs/common';
import {
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { SupportAdminService } from './support-admin.service';

/**
 * Controller for handling admin-specific support requests
 */
@ApiTags('Admin - Support')
@AdminOnly()
@Controller({ path: 'admin/support', version: '1' })
export class SupportAdminController {
  constructor(private readonly supportService: SupportAdminService) {}

  /**
   * Get all contact messages (admin only)
   */
  @Get('contact')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get all contact messages' })
  @ApiQuery({
    name: 'skip',
    required: false,
    type: Number,
    description: 'Number of records to skip',
    example: 0,
  })
  @ApiQuery({
    name: 'take',
    required: false,
    type: Number,
    description: 'Number of records to return',
    example: 10,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Paginated list of contact messages',
  })
  async getContactMessages(
    @Query('skip') skip?: number,
    @Query('take') take?: number,
  ) {
    return await this.supportService.getContactMessages(
      Number(skip) || 0,
      Number(take) || 10,
    );
  }

  /**
   * Get all feedback submissions (admin only)
   */
  @Get('feedback')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get all feedback submissions' })
  @ApiQuery({
    name: 'skip',
    required: false,
    type: Number,
    description: 'Number of records to skip',
    example: 0,
  })
  @ApiQuery({
    name: 'take',
    required: false,
    type: Number,
    description: 'Number of records to return',
    example: 10,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Paginated list of feedback submissions',
  })
  async getFeedbackSubmissions(
    @Query('skip') skip?: number,
    @Query('take') take?: number,
  ) {
    return await this.supportService.getFeedbackSubmissions(
      Number(skip) || 0,
      Number(take) || 10,
    );
  }

  /**
   * Mark a contact message as read (admin only)
   */
  @Patch('contact/:id/read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark a contact message as read' })
  @ApiParam({
    name: 'id',
    description: 'Contact message ID',
    type: String,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Contact message marked as read',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Contact message not found',
  })
  async markContactMessageAsRead(@Param('id') id: string) {
    return await this.supportService.markContactMessageAsRead(id);
  }

  /**
   * Mark a feedback submission as read (admin only)
   */
  @Patch('feedback/:id/read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark a feedback submission as read' })
  @ApiParam({
    name: 'id',
    description: 'Feedback ID',
    type: String,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Feedback marked as read',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Feedback not found',
  })
  async markFeedbackAsRead(@Param('id') id: string) {
    return await this.supportService.markFeedbackAsRead(id);
  }
}
