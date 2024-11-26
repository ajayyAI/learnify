import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const RegisterSchema = z.object({
  email: z
    .string()
    .email("Invalid email format")
    .describe("User's email address"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .describe("User's password"),
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .describe("User's full name"),
});

export class RegisterDto extends createZodDto(RegisterSchema) {}
