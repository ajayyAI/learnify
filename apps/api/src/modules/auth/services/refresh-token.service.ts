import { Injectable, Logger } from "@nestjs/common";
import { InvalidSessionToken } from "../exceptions/auth.exceptions";
import { JwtService } from "../jwt/jwt.service";
import { SessionService } from "./session.service";

@Injectable()
export class RefreshTokenService {
  private readonly logger = new Logger(RefreshTokenService.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly sessionService: SessionService,
  ) {}

  async refresh(refreshToken: string) {
    this.logger.log("Refreshing tokens");

    try {
      // verify session
      const session = await this.sessionService.getSession(refreshToken);

      if (!session) {
        this.logger.error("Invalid refresh token");
        throw new InvalidSessionToken();
      }

      const tokens = await this.jwtService.refreshTokens(refreshToken);

      await this.sessionService.updateSession(
        refreshToken,
        tokens.refreshToken,
        tokens.expiresIn,
      );

      return {
        message: "Tokens refreshed successfully",
        tokens,
      };
    } catch (error) {
      this.logger.error("Token refresh failed:", error);
      throw error;
    }
  }
}
