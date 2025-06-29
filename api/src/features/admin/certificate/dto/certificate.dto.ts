import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

/**
 * Schema for revoking a certificate (Admin)
 */
export const RevokeCertificateSchema = z.object({
  revocationReason: z
    .string()
    .min(3)
    .max(500)
    .describe('Reason for revoking the certificate'),
});

export class RevokeCertificateDto extends createZodDto(
  RevokeCertificateSchema,
) {}

/**
 * Schema for generating a certificate (Admin)
 */
export const GenerateCertificateSchema = z.object({
  enrollmentId: z
    .string()
    .cuid()
    .describe('Enrollment ID to generate certificate for'),
});

export class GenerateCertificateDto extends createZodDto(
  GenerateCertificateSchema,
) {}
