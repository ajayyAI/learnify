import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '@thallesp/nestjs-better-auth';

@ApiTags('API')
@Controller({
  version: '1',
  path: '/',
})
export class HealthController {
  @Get('health')
  @Public()
  @ApiOperation({ summary: 'Check API health' })
  @ApiResponse({
    status: 200,
    description: 'API is healthy',
    schema: {
      type: 'string',
      example: 'OK',
    },
  })
  check(): string {
    return 'OK';
  }
}
