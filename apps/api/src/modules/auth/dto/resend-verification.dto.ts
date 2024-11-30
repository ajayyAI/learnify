import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const TokenVerificationSchema = z.object({
  email: z
    .string()
    .email("Invalid email format")
    .describe("User's email address"),
});

export class VerificationDto extends createZodDto(
  TokenVerificationSchema,
) {}
