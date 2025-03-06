import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { UserRole } from "@prisma/client";
import { ROLES_KEY } from "../decorators/roles.decorator";

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();

    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // If no roles specified, it's a public route
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const { user } = request;
    // For role-protected routes, user must be authenticated
    if (!user) {
      throw new UnauthorizedException("Authentication required for this route");
    }

    // For role-protected routes, user must have a role
    if (!user.role) {
      throw new ForbiddenException("User role required for this route");
    }

    // Special case: ADMIN role has access to everything
    if (user.role === UserRole.ADMIN) {
      return true;
    }

    // Check if user has one of the required roles
    if (!requiredRoles.includes(user.role)) {
      throw new ForbiddenException(
        `Access denied. Required roles: ${requiredRoles.join(", ")}`,
      );
    }

    return true;
  }
}
