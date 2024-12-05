import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService as NestJwtService } from "@nestjs/jwt";

export interface JwtPayload {
  sub: string;
  role: string;
  email?: string;
  id: string;
  tokenType?: "access" | "refresh";
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

@Injectable()
export class JwtService {
  constructor(
    private readonly jwtService: NestJwtService,
    private readonly configService: ConfigService,
  ) {}

  async generateTokens(
    payload: Omit<JwtPayload, "tokenType">,
  ): Promise<TokenResponse> {
    const [accessToken, refreshToken] = await Promise.all([
      this.generateAccessToken(payload),
      this.generateRefreshToken(payload),
    ]);

    const expiresIn = this.getAccessTokenExpiryTime();

    return {
      accessToken,
      refreshToken,
      expiresIn,
    };
  }

  private generateAccessToken(
    payload: Omit<JwtPayload, "tokenType">,
  ): Promise<string> {
    const tokenPayload: JwtPayload = {
      ...payload,
      tokenType: "access",
    };

    return this.jwtService.signAsync(tokenPayload, {
      secret: this.configService.get<string>("JWT_ACCESS_SECRET"),
      expiresIn: this.configService.get<string>("JWT_ACCESS_EXPIRY"),
    });
  }

  private generateRefreshToken(
    payload: Omit<JwtPayload, "tokenType">,
  ): Promise<string> {
    const tokenPayload: JwtPayload = {
      ...payload,
      tokenType: "refresh",
    };

    return this.jwtService.signAsync(tokenPayload, {
      secret: this.configService.get<string>("JWT_REFRESH_SECRET"),
      expiresIn: this.configService.get<string>("JWT_REFRESH_EXPIRY"),
    });
  }

  async verifyAccessToken(token: string): Promise<JwtPayload> {
    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret: this.configService.get<string>("JWT_ACCESS_SECRET"),
      });

      if (payload.tokenType !== "access") {
        throw new UnauthorizedException("Invalid token type");
      }

      return payload;
    } catch (_error) {
      throw new UnauthorizedException("Invalid access token");
    }
  }

  async verifyRefreshToken(token: string): Promise<JwtPayload> {
    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret: this.configService.get<string>("JWT_REFRESH_SECRET"),
      });

      if (payload.tokenType !== "refresh") {
        throw new UnauthorizedException("Invalid token type");
      }

      return payload;
    } catch (_error) {
      throw new UnauthorizedException("Invalid refresh token");
    }
  }

  async refreshTokens(refreshToken: string): Promise<TokenResponse> {
    const payload = await this.verifyRefreshToken(refreshToken);
    const { sub, role, email, id } = payload;

    return this.generateTokens({ sub, role, email, id });
  }

  private getAccessTokenExpiryTime(): number {
    const expiryString = this.configService.get<string>(
      "JWT_ACCESS_EXPIRY",
      "15m",
    );
    const multiplier = expiryString.endsWith("m")
      ? 60
      : expiryString.endsWith("h")
        ? 3600
        : expiryString.endsWith("d")
          ? 86400
          : 1;

    const value = Number.parseInt(expiryString);
    return value * multiplier * 1000; // Convert to milliseconds
  }

  decodeToken(token: string): JwtPayload {
    return this.jwtService.decode(token) as JwtPayload;
  }
}
