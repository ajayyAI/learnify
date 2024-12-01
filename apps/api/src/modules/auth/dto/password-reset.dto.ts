import { createZodDto } from "nestjs-zod";
import { z } from "zod";
import { passwordSchema } from "./register.dto";

const PasswordResetSchema = z.object({
  newPassword: passwordSchema.describe("User's new password"),
  token: z
    .string()
    .min(1, "Token is required")
    .regex(/^[a-v0-9]{24}$/, "Invalid token format")
    .describe("The reset token sent to the user's email"),
});

export class PasswordResetDto extends createZodDto(PasswordResetSchema) {}
