import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const LoginSchema = z.object({
  email: z
      .string()
      .email("Invalid email format")
      .min(3, "Email is too short")
      .max(255, "Email is too long")
      .describe("User's email address"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .describe("User's password")
});

export class LoginDto extends createZodDto(LoginSchema) {}
