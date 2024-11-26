import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const VerifyTokenSchema = z.object({
  token: z
    .string()
    .uuid("Invalid token format")
    .min(1, "Token is required")
    .describe("The verification token sent to the user's email"),
});

export class VerifyTokenDto extends createZodDto(VerifyTokenSchema) {}
