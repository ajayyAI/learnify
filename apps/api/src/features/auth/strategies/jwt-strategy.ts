import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";

import { ConfigService } from "@nestjs/config";
import { UserService } from "src/features/user/user.service";
import { JwtPayload } from "../jwt/jwt.service";
import { JWT_ACCESS } from "./strategy.token";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, JWT_ACCESS) {
  constructor(
    configService: ConfigService,
    private readonly userService: UserService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: configService.get("JWT_ACCESS_SECRET"),
      ignoreExpiration: false,
    });
  }

  public async validate(payload: JwtPayload) {
    const user = await this.userService.findById(payload.id);

    if (!user) {
      throw new UnauthorizedException();
    }

    if (user.role !== payload.role) {
      throw new UnauthorizedException("Invalid role. Please log in again.");
    }

    if (!user?.emailVerified) {
      throw new UnauthorizedException("Please verify your email");
    }

    return user;
  }
}
