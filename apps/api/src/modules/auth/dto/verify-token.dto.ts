import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const VerifyTokenSchema = z.object({
  token: z
    .string()
    .min(1, "Token is required")
    .regex(/^[a-v0-9]{24}$/, "Invalid token format")
    .describe("The verification token sent to the user's email"),
});

export class VerifyTokenDto extends createZodDto(VerifyTokenSchema) {}
