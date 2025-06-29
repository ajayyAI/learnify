import { CurrentUser, Roles } from '@/core/decorators';
import {
  Controller,
  ForbiddenException,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import type { CourseInstructor } from '@prisma/client';
import { InstructorService } from './instructor.service';

@ApiTags('Instructors')
@Controller({
  path: 'courses/:courseId/instructors',
  version: '1',
})
export class InstructorController {
  constructor(private readonly instructorService: InstructorService) {}

  // ===== ACCEPT =====
  @Post(':instructorId/accept')
  @Roles(UserRole.STUDENT, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Accept instructor invite' })
  @ApiParam({ name: 'courseId', description: 'Course ID' })
  @ApiParam({ name: 'instructorId', description: 'Instructor user ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Invite accepted successfully',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden' })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Invite not found',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid or already-handled invite',
  })
  async acceptInvite(
    @Param('courseId') courseId: string,
    @Param('instructorId') instructorId: string,
    @CurrentUser() user: { id: string },
  ): Promise<CourseInstructor> {
    if (user.id !== instructorId) {
      throw new ForbiddenException('You can only accept your own invite');
    }
    return await this.instructorService.accept(courseId, instructorId);
  }

  // ===== DECLINE =====
  @Post(':instructorId/decline')
  @Roles(UserRole.STUDENT, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Decline instructor invite' })
  @ApiParam({ name: 'courseId', description: 'Course ID' })
  @ApiParam({ name: 'instructorId', description: 'Instructor user ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Invite declined successfully',
    type: Number,
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden' })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Invite not found',
  })
  async declineInvite(
    @Param('courseId') courseId: string,
    @Param('instructorId') instructorId: string,
    @CurrentUser() user: { id: string },
  ): Promise<{ count: number }> {
    if (user.id !== instructorId) {
      throw new ForbiddenException('You can only decline your own invite');
    }
    return await this.instructorService.decline(courseId, instructorId);
  }
}
