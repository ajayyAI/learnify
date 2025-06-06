import { AppConfigService } from '@/core/config/config.service';
import { CurrentUser, Roles } from '@/core/decorators';
import { EmailService } from '@/infrastructure/email/email.service';
import {
  Body,
  Controller,
  DefaultValuePipe,
  Delete,
  ForbiddenException,
  HttpCode,
  HttpStatus,
  Param,
  ParseBoolPipe,
  Patch,
  Post,
  Query,
  UseGuards,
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
import type { CourseInstructor } from '@prisma/client';
import { CourseOwnerGuard } from '../course/guards/course-owner.guard';
import {
  InstructorActionDto,
  InstructorInviteDto,
  InstructorUpdateDto,
} from './dto';
import { InstructorService } from './instructor.service';

@ApiTags('Instructors')
@Controller({
  path: 'courses/:courseId/instructors',
  version: '1',
})
export class InstructorController {
  constructor(
    private readonly instructorService: InstructorService,
    private readonly emailService: EmailService,
    private readonly configService: AppConfigService,
  ) {}

  @Post(':instructorId')
  @Roles(UserRole.ADMIN)
  @UseGuards(CourseOwnerGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Add instructor to course' })
  @ApiParam({ name: 'courseId', description: 'Course ID' })
  @ApiParam({ name: 'instructorId', description: 'Instructor user ID' })
  @ApiQuery({
    name: 'isFeatured',
    required: false,
    type: Boolean,
    description: 'Whether the instructor is featured',
  })
  @ApiQuery({
    name: 'canEdit',
    required: false,
    type: Boolean,
    description: 'Whether the instructor can edit the course',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Instructor added successfully',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Forbidden resource',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course or instructor not found',
  })
  async addInstructor(
    @Param('courseId') courseId: string,
    @Param('instructorId') instructorId: string,
    @Query('isFeatured', new DefaultValuePipe(false), ParseBoolPipe)
    isFeatured: boolean,
    @Query('canEdit', new DefaultValuePipe(false), ParseBoolPipe)
    canEdit: boolean,
    @CurrentUser() user: { id: string },
  ): Promise<void> {
    return await this.instructorService.addInstructor(
      courseId,
      instructorId,
      isFeatured,
      canEdit,
      user.id,
    );
  }

  @Delete(':instructorId')
  @Roles(UserRole.ADMIN)
  @UseGuards(CourseOwnerGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove instructor from course' })
  @ApiParam({ name: 'courseId', description: 'Course ID' })
  @ApiParam({ name: 'instructorId', description: 'Instructor user ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Instructor removed successfully',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Forbidden resource',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course or instructor not found',
  })
  async removeInstructor(
    @Param('courseId') courseId: string,
    @Param('instructorId') instructorId: string,
  ): Promise<void> {
    return await this.instructorService.hardRemoveInstructor(
      courseId,
      instructorId,
    );
  }

  // ===== INVITE =====
  @Post()
  @Roles(UserRole.ADMIN)
  @UseGuards(CourseOwnerGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Invite instructors to course' })
  @ApiParam({ name: 'courseId', description: 'Course ID' })
  @ApiBody({ type: InstructorInviteDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Instructors invited successfully',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Forbidden resource',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course not found',
  })
  async inviteInstructors(
    @Param('courseId') courseId: string,
    @Body() dto: InstructorInviteDto,
    @CurrentUser() inviter: { id: string },
  ): Promise<{ success: boolean }> {
    await this.instructorService.invite(
      courseId,
      inviter.id,
      dto.userIds,
      dto.role,
      {
        isFeatured: dto.isFeatured,
        canEdit: dto.canEdit,
        canManageQA: dto.canManageQA,
      },
    );

    // Send email invites
    const course = await this.instructorService.findCourse(courseId);
    const appUrl =
      this.configService.get('FRONTEND_URL') ??
      this.configService.get('BACKEND_URL');
    for (const instructorId of dto.userIds) {
      const user = await this.instructorService.findUser(instructorId);

      if (user?.email) {
        const acceptUrl = `${appUrl}/courses/${courseId}/instructors/${instructorId}/accept`;
        await this.emailService.sendInstructorInviteEmail({
          to: user.email,
          name: user.name,
          url: acceptUrl,
          courseTitle: course.title,
        });
      }
    }
    return { success: true };
  }

  // ===== ACCEPT =====
  @Post(':instructorId/accept')
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Accept instructor invite' })
  @ApiParam({ name: 'courseId', description: 'Course ID' })
  @ApiParam({ name: 'instructorId', description: 'Instructor user ID' })
  @ApiBody({ type: InstructorActionDto })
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
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Decline instructor invite' })
  @ApiParam({ name: 'courseId', description: 'Course ID' })
  @ApiParam({ name: 'instructorId', description: 'Instructor user ID' })
  @ApiBody({ type: InstructorActionDto })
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

  // ===== UPDATE PERMISSIONS / ROLE =====
  @Patch(':instructorId')
  @Roles(UserRole.ADMIN)
  @UseGuards(CourseOwnerGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update instructor role and permissions' })
  @ApiParam({ name: 'courseId', description: 'Course ID' })
  @ApiParam({ name: 'instructorId', description: 'Instructor user ID' })
  @ApiBody({ type: InstructorUpdateDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Instructor updated successfully',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden' })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course or instructor not found',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid update data',
  })
  async updateInstructor(
    @Param('courseId') courseId: string,
    @Param('instructorId') instructorId: string,
    @Body() dto: InstructorUpdateDto,
  ): Promise<CourseInstructor> {
    return await this.instructorService.update(courseId, instructorId, dto);
  }
}
