import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { AuthProvider } from "@prisma/client";
import { Request } from "express";
import { Profile, Strategy } from "passport-google-oauth20";
import { OAuthService } from "../services/oauth.service";
import { GOOGLE_OAUTH } from "./strategy.token";

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, GOOGLE_OAUTH) {
  constructor(
    configService: ConfigService,
    private readonly oAuthService: OAuthService,
  ) {
    super({
      clientID: configService.get<string>("GOOGLE_CLIENT_ID"),
      clientSecret: configService.get<string>("GOOGLE_CLIENT_SECRET"),
      callbackURL: `${configService.get<string>("APP_URL")}/api/v1/auth/google/callback`,
      scope: ["email", "profile"],
      passReqToCallback: true,
    });
  }

  async validate(
    _req: Request,
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
  ) {
    const { id, name, emails, photos } = profile;

    if (!name.familyName) {
      name.familyName = "";
    }

    const user = await this.oAuthService.oauthLogin(AuthProvider.GOOGLE, {
      email: emails[0].value,
      name: `${name.givenName} ${name.familyName || ""}`.trim(),
      image: photos[0]?.value,
      providerAccountId: id,
    });

    return user;
  }
}
