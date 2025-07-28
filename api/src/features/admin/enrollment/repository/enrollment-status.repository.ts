import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import { Injectable, NotFoundException } from '@nestjs/common';
import { Enrollment, EnrollmentStatus, Prisma } from '@prisma/client';
import { StatusUpdateDto } from '../dto';

/**
 * Repository for managing enrollment status (Admin scope)
 */
@Injectable()
export class EnrollmentStatusRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Update an enrollment's status
   * @param id Enrollment ID
   * @param status New status value or status update DTO
   * @returns The updated enrollment
   * @throws NotFoundException if the enrollment is not found
   */
  async updateStatus(
    id: string,
    status: string | StatusUpdateDto,
  ): Promise<Enrollment> {
    // Check if enrollment exists
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id },
    });

    if (!enrollment) {
      throw new NotFoundException(`Enrollment with ID '${id}' not found`);
    }

    // Extract status value from input
    const statusValue: EnrollmentStatus =
      typeof status === 'string' ? (status as EnrollmentStatus) : status.status;

    // Prepare data for update
    const updateData: Prisma.EnrollmentUpdateInput = {
      status: statusValue,
      lastAccessedAt: new Date(),
    };

    // Add completedAt when status is changed to COMPLETED
    if (
      statusValue === EnrollmentStatus.COMPLETED &&
      enrollment.status !== EnrollmentStatus.COMPLETED
    ) {
      updateData.completedAt = new Date();
    }

    // Remove completedAt when status is changed from COMPLETED to something else
    if (
      statusValue !== EnrollmentStatus.COMPLETED &&
      enrollment.status === EnrollmentStatus.COMPLETED
    ) {
      updateData.completedAt = null;
    }

    // Update the enrollment
    return this.prisma.enrollment.update({
      where: { id },
      data: updateData,
    });
  }
}
