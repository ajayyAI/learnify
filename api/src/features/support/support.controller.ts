import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  ValidationPipe,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '@thallesp/nestjs-better-auth';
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
}
