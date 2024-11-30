import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { Request } from "express";
import { ExtractJwt, Strategy } from "passport-jwt";
import { UserService } from "src/modules/user/user.service";
import { JwtPayload } from "../jwt/jwt.service";
import { JWT_REFRESH } from "./strategy.token";

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(
  Strategy,
  JWT_REFRESH,
) {
  constructor(
    configService: ConfigService,
    private readonly userService: UserService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: configService.get("JWT_REFRESH_SECRET"),
      ignoreExpiration: false,
      passReqToCallback: true,
    });
  }

  public async validate(req: Request, payload: JwtPayload) {
    // Ensure it's a refresh token
    if (payload.tokenType !== "refresh") {
      throw new UnauthorizedException("Invalid token type");
    }

    const user = await this.userService.findById(payload.id);
    if (!user) {
      throw new UnauthorizedException("User not found");
    }

    // Add the refresh token to the request for potential reuse
    const token = ExtractJwt.fromAuthHeaderAsBearerToken()(req);
    return {
      ...user,
      refreshToken: token,
    };
  }
}
