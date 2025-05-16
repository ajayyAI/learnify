import { CertificateStatus } from "@prisma/client";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";

/**
 * Schema for verifying a certificate
 */
export const VerifyCertificateSchema = z
  .object({
    serialNumber: z.string().optional(),
    publicViewId: z.string().optional(),
  })
  .refine((data) => data.serialNumber || data.publicViewId, {
    message: "Either serialNumber or publicViewId must be provided",
  });

export type VerifyCertificateDto = z.infer<typeof VerifyCertificateSchema>;

/**
 * Schema for revoking a certificate
 */
export const RevokeCertificateSchema = z.object({
  revocationReason: z
    .string()
    .min(3)
    .max(500)
    .describe("Reason for revoking the certificate"),
});

export class RevokeCertificateDto extends createZodDto(
  RevokeCertificateSchema,
) {}

/**
 * Schema for updating certificate status
 */
export const UpdateCertificateStatusSchema = z.object({
  status: z
    .nativeEnum(CertificateStatus)
    .describe("New status for the certificate"),
  reason: z
    .string()
    .min(3)
    .max(500)
    .optional()
    .describe("Reason for status change (required for REVOKED status)"),
});

export class UpdateCertificateStatusDto extends createZodDto(
  UpdateCertificateStatusSchema,
) {}

/**
 * Schema for generating a certificate
 */
export const GenerateCertificateSchema = z.object({
  enrollmentId: z
    .string()
    .cuid()
    .describe("Enrollment ID to generate certificate for"),
});

export class GenerateCertificateDto extends createZodDto(
  GenerateCertificateSchema,
) {}
