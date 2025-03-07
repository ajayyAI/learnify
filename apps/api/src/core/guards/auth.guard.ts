import { IS_PUBLIC_KEY } from "@/core/decorators/public.decorator";
import { AuthService } from "@/features/auth/auth.service";
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { fromNodeHeaders } from "better-auth/node";

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private authService: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (request.path.startsWith("/api/auth/")) {
      return true;
    }

    try {
      const session = await this.authService.auth.api.getSession({
        headers: fromNodeHeaders(request.headers),
      });

      if (session) {
        request.user = session.user;
      }

      if (isPublic) {
        return true;
      }

      if (!session) {
        throw new UnauthorizedException("Authentication required");
      }

      return true;
    } catch (_error) {
      // For public routes, allow access even if authentication fails
      if (isPublic) {
        return true;
      }

      // For protected routes, deny access
      throw new UnauthorizedException("Authentication failed");
    }
  }
}
