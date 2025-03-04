import { IS_PUBLIC_KEY } from "@/core/decorators/public.decorator";
import { UnauthorizedException } from "@/core/exceptions/unauthorized.exception";
import { AuthService } from "@/features/auth/auth.service";
import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { fromNodeHeaders } from "better-auth/node";

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private authService: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest();

    if (request.path.startsWith("/api/auth/")) {
      return true;
    }

    try {
      const session = await this.authService.auth.api.getSession({
        headers: fromNodeHeaders(request.headers),
      });

      if (!session) {
        throw new UnauthorizedException("Authentication required");
      }

      request.user = session.user;

      return true;
    } catch (_error) {
      throw new UnauthorizedException("Authentication failed");
    }
  }
}
