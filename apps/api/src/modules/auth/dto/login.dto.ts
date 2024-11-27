import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const LoginSchema = z.object({
  email: z
    .string()
    .email("Invalid email format")
    .describe("User's email address"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .describe("User's password"),
  twoFactorCode: z.string().optional().describe("2FA code"),
});

export class LoginDto extends createZodDto(LoginSchema) {}
