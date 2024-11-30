import { createZodDto } from "nestjs-zod";
import { z } from "zod";
import { passwordSchema } from "./register.dto";

const PasswordResetSchema = z.object({
  newPassword: passwordSchema.describe("User's new password"),
  token: z
    .string()
    .uuid("Invalid token format")
    .min(1, "Token is required")
    .describe("The verification token sent to the user's email"),
});

export class PasswordResetDto extends createZodDto(
  PasswordResetSchema,
) {}
