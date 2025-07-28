import { AdminOnly, Roles } from '@/core/decorators';
import {
  Controller,
  DefaultValuePipe,
  Get,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { DashboardService } from './dashboard.service';

@ApiTags('Admin - Dashboard')
@AdminOnly()
@Controller({
  path: 'admin/dashboard',
  version: '1',
})
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('analytics')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get dashboard analytics data' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Dashboard analytics data retrieved successfully',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Forbidden resource',
  })
  async getDashboardAnalytics() {
    return await this.dashboardService.getDashboardAnalytics();
  }

  @Get('enrollment-chart')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get enrollment chart data' })
  @ApiQuery({
    name: 'months',
    required: false,
    type: Number,
    description: 'Number of months to include in the chart',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Enrollment chart data retrieved successfully',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Forbidden resource',
  })
  async getEnrollmentChartData(
    @Query('months', new DefaultValuePipe(12), ParseIntPipe) months: number,
  ) {
    return await this.dashboardService.getEnrollmentChartData(months);
  }

  @Get('recent-enrollments')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get recent enrollments' })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Number of recent enrollments to return',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Recent enrollments retrieved successfully',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Forbidden resource',
  })
  async getRecentEnrollments(
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
  ) {
    return await this.dashboardService.getRecentEnrollments(limit);
  }

  @Get('recent-users')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get recent users' })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Number of recent users to return',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Recent users retrieved successfully',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Forbidden resource',
  })
  async getRecentUsers(
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
  ) {
    return await this.dashboardService.getRecentUsers(limit);
  }
}
