import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';


import { JWT_ACCESS } from './strategy.token';
import { ConfigService } from '@nestjs/config';
import { UserService } from 'src/modules/user/user.service';
import { JwtPayload } from '../jwt/jwt.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, JWT_ACCESS) {
  constructor(configService: ConfigService, private readonly userService: UserService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: configService.get('JWT_ACCESS_SECRET'),
      ignoreExpiration: false,
    });
  }

  public async validate(payload: JwtPayload) {
    const user = await this.userService.findById(payload.id);

    if (!user) {
      throw new UnauthorizedException()
    }

    return user;
  }
}
