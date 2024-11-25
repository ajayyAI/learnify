import { z } from "zod";

export const validationSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.coerce.number().default(3001),
  API_PREFIX: z.string().default("api"),
  API_VERSION: z.string().default("v1"),
  ENABLE_SWAGGER: z.coerce.boolean().optional(),
  CORS_ORIGINS: z.string().optional(),
  DATABASE_URL: z.string().url(),
});

export type Config = z.infer<typeof validationSchema>;
