import { Enrollment } from "@prisma/client";

/**
 * Enrollment status update result
 */
export interface EnrollmentStatusUpdateResult {
  readonly updated: Enrollment;
  readonly previous: Enrollment;
}

/**
 * Enrollment with relations
 */
export type EnrollmentWithRelations = Enrollment & {
  certificate?: {
    id: string;
    issuedAt: Date;
  };
};
