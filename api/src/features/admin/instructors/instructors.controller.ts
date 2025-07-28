import { AdminOnly, CurrentUser } from '@/core/decorators';
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  UsePipes,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ZodValidationPipe } from 'nestjs-zod';
import { CourseInstructorsUpdateDto } from './dto/course-instructors-update.dto';
import { InstructorsService } from './instructors.service';

@ApiTags('Admin - Instructors')
@AdminOnly()
@Controller({ path: 'admin/courses/:courseId/instructors', version: '1' })
@UsePipes(ZodValidationPipe)
export class InstructorsController {
  constructor(private readonly instructorsService: InstructorsService) {}

  @Patch()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Sync course instructors (Admin only)',
    description:
      'Replaces the full list of instructors for a course. This is a full sync operation.',
  })
  @ApiParam({
    name: 'courseId',
    description: 'The CUID of the course to update',
    type: 'string',
    format: 'cuid',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Instructors synced successfully',
  })
  async updateCourseInstructors(
    @Param('courseId') courseId: string,
    @CurrentUser() user: { id: string },
    @Body() updateDto: CourseInstructorsUpdateDto,
  ) {
    return await this.instructorsService.updateCourseInstructors(
      courseId,
      user.id,
      updateDto,
    );
  }
}
