import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { Public } from "../../core/decorators/public.decorator";

@ApiTags("Health")
@Controller({
  path: "health",
  version: "1",
})
export class HealthController {
  @Get()
  // @Public()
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
