import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { AuthGuard } from "@nestjs/passport";
import { Observable } from "rxjs";
import { JWT_ACCESS } from "../../modules/auth/strategies/strategy.token";
import { TUser } from "../../modules/user/user.types";
import { IS_PUBLIC_KEY } from "../decorators/public.decorator";

@Injectable()
export class GlobalAuthGuard extends AuthGuard(JWT_ACCESS) {
  constructor(private reflector: Reflector) {
    super();
  }

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    return super.canActivate(context);
  }

  handleRequest<TResult = TUser>(
    err: Error | null,
    user: TResult | false,
    info?: Error | string,
  ): TResult {
    if (err || !user) {
      throw err || new UnauthorizedException(info?.toString());
    }
    return user;
  }
}
