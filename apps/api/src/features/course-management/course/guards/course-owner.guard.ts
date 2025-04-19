import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
} from "@nestjs/common";
import { InstructorStatus, UserRole } from "@prisma/client";

/**
 * Guard that ensures a user can only access/modify courses they own or are an instructor for
 * Admins can access all courses
 */
@Injectable()
export class CourseOwnerGuard implements CanActivate {
  private readonly logger = new Logger(CourseOwnerGuard.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Determines if the current user can access the requested course
   * @param context - Execution context
   * @returns True if user has permission, throws ForbiddenException otherwise
   */
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    // If no user is authenticated, deny access
    if (!user) {
      throw new ForbiddenException(
        "Authentication required to access this resource",
      );
    }

    // Admins can access all courses
    if (user.role === UserRole.ADMIN) {
      return true;
    }

    // Get course ID from request parameters
    const courseId = request.params.id;
    if (!courseId) {
      this.logger.warn(
        "CourseOwnerGuard used on route without course ID parameter",
      );
      return false;
    }

    // Verify course exists and user is owner or instructor
    const course = await this.prisma.course.findUnique({
      where: { id: courseId, deletedAt: null },
      include: {
        instructors: {
          where: { instructorId: user.id },
        },
      },
    });

    if (!course) {
      return false;
    }
    const acceptedRelation = course.instructors.find(
      (rel) => rel.status === InstructorStatus.ACCEPTED,
    );
    const isAcceptedInstructor = Boolean(acceptedRelation);

    // Check if user is the creator of the course
    const isCreator = course.creatorId === user.id;

    const canEdit =
      acceptedRelation?.canEdit &&
      ["POST", "PATCH", "PUT", "DELETE"].includes(request.method);

    if (
      isCreator ||
      (isAcceptedInstructor && (request.method === "GET" || canEdit))
    ) {
      return true;
    }

    throw new ForbiddenException(
      "You don't have permission to access this course",
    );
  }
}
