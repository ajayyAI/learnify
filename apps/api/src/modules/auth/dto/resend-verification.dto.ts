import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const ResendTokenVerificationSchema = z.object({
  email: z
    .string()
    .email("Invalid email format")
    .describe("User's email address"),
});

export class ResendVerificationDto extends createZodDto(
  ResendTokenVerificationSchema,
) {}
