import { Public, Roles } from '@/core/decorators';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { ContactDto, FeedbackDto } from './dto';
import { SupportService } from './support.service';

/**
 * Controller for handling support-related requests
 */
@ApiTags('support')
@Controller({
  path: 'support',
  version: '1',
})
export class SupportController {
  constructor(private readonly supportService: SupportService) {}

  /**
   * Submit a contact form message
   */
  @Post('contact')
  @Public()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Submit a contact form message' })
  @ApiBody({ type: ContactDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Contact message submitted successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input data',
  })
  async submitContactForm(
    @Body(new ValidationPipe({ transform: true })) dto: ContactDto,
  ) {
    return await this.supportService.submitContactForm(dto);
  }

  /**
   * Submit feedback
   */
  @Post('feedback')
  @Public()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Submit feedback',
    description: 'Submit user feedback with sentiment and metadata information',
  })
  @ApiBody({
    type: FeedbackDto,
    description: 'Feedback data including sentiment emoji and browser metadata',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Feedback submitted successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input data',
  })
  async submitFeedback(
    @Body(new ValidationPipe({ transform: true })) dto: FeedbackDto,
  ) {
    return await this.supportService.submitFeedback(dto);
  }

  /**
   * Get all contact messages (admin only)
   */
  @Get('contact')
  @Roles(UserRole.ADMIN)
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
  @Roles(UserRole.ADMIN)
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
  @Roles(UserRole.ADMIN)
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
  @Roles(UserRole.ADMIN)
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
