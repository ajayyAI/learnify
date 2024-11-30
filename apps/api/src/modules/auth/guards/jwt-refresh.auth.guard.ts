import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { JWT_REFRESH } from '../strategies/strategy.token';


@Injectable()
export class JwtRefreshAuthGuard extends AuthGuard(JWT_REFRESH) {}
