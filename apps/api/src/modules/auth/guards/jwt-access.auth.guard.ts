import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { JWT_ACCESS } from '../strategies/strategy.token';


@Injectable()
export class JwtAccessAuthGuard extends AuthGuard(JWT_ACCESS) {}
