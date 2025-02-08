import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const userRoleEnum = z.enum(["USER", "INSTRUCTOR"]);

const updateUserDto = z
  .object({
    role: userRoleEnum,
  })
  .strict();

export class UpdateUserDto extends createZodDto(updateUserDto) {}
