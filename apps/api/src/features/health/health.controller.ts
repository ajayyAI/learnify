import { Public } from "@/core/decorators/public.decorator";
import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";

@Public()
@ApiTags("Health")
@Controller({
  path: "health",
  version: "1",
})
export class HealthController {
  @Get()
  @ApiOperation({ summary: "Check API health" })
  @ApiResponse({
    status: 200,
    description: "API is healthy",
    content: {
      "text/plain": {
        schema: {
          type: "string",
          example: "OK",
        },
      },
    },
  })
  check(): string {
    return "OK";
  }
}
