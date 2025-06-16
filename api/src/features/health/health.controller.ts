import { Public } from '@/core/decorators/public.decorator';
import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

@Public()
@ApiTags('API')
@Controller({
  version: '1',
  path: '/',
})
export class HealthController {
  @Get('health')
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
