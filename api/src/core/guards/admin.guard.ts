import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@prisma/client';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

/**
 * AdminGuard - Enforces admin-only access for protected modules/routes
 *
 * This guard is designed to be used at the module level to protect entire
 * admin sections of the application. It provides:
 * - Strict admin role validation
 * - Proper error handling with specific messages
 * - Respect for public route markers
 * - Comprehensive logging for security auditing
 *
 * Usage:
 * - Apply to modules that require admin access
 * - Can be bypassed with @Public() decorator for specific routes
 * - Works in conjunction with existing AuthGuard
 */
@Injectable()
export class AdminGuard implements CanActivate {
  private readonly logger = new Logger(AdminGuard.name);

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();

    // Check if route is marked as public
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const user = request.user;

    // Ensure user is authenticated (should be handled by AuthGuard, but double-check)
    if (!user) {
      this.logger.warn(
        `Unauthenticated access attempt to admin route: ${request.method} ${request.url}`,
      );
      throw new UnauthorizedException(
        'Authentication required to access admin resources',
      );
    }

    // Ensure user has a role
    if (!user.role) {
      this.logger.warn(
        `User ${user.id} attempted admin access without role assignment`,
      );
      throw new ForbiddenException(
        'User role assignment required for admin access',
      );
    }

    // Check if user is active
    if (!user.isActive) {
      this.logger.warn(
        `Inactive user ${user.id} attempted admin access: ${request.method} ${request.url}`,
      );
      throw new ForbiddenException(
        'Account is inactive. Contact administrator for assistance.',
      );
    }

    // Enforce admin role requirement
    if (user.role !== UserRole.ADMIN) {
      this.logger.warn(
        `Non-admin user ${user.id} (role: ${user.role}) attempted admin access: ${request.method} ${request.url}`,
      );
      throw new ForbiddenException(
        'Administrator privileges required to access this resource',
      );
    }

    // Log successful admin access for security auditing
    this.logger.log(
      `Admin access granted to user ${user.id}: ${request.method} ${request.url}`,
    );

    return true;
  }
}
