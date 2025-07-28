import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import { InstructorStatus } from '@prisma/client';

/**
 * Fetch instructor names for a course ordered by role priority.
 * LEAD instructors first, then CO_INSTRUCTOR, then TEACHING_ASSISTANT.
 *
 * @param prisma - Prisma service instance
 * @param courseId - Course ID
 * @returns Array of instructor names in display order
 */
export async function getCourseInstructorNames(
  prisma: PrismaService,
  courseId: string,
): Promise<string[]> {
  const courseInstructors = await prisma.courseInstructor.findMany({
    where: {
      courseId,
      status: InstructorStatus.ACCEPTED,
    },
    select: {
      role: true,
      instructor: {
        select: {
          name: true,
        },
      },
    },
    orderBy: {
      role: 'asc',
    },
  });

  return courseInstructors.map((ci) => ci.instructor.name);
}
