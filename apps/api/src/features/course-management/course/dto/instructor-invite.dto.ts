import { InstructorRole } from "@prisma/client";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";

export const InstructorInviteSchema = z
  .object({
    userIds: z.string().array().min(1),
    role: z.nativeEnum(InstructorRole).optional(),
    isFeatured: z.boolean().optional(),
    canEdit: z.boolean().optional(),
    canManageQA: z.boolean().optional(),
  })
  .strict();

export class InstructorInviteDto extends createZodDto(InstructorInviteSchema) {}
