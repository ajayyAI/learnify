import crypto from "node:crypto";
import { Injectable } from "@nestjs/common";
import { CustomVerificationToken } from "@prisma/client";
import { v4 as uuidv4 } from "uuid";
import { TokenRepository } from "./token.repository";

@Injectable()
export class TokenService {
  constructor(private tokenRepository: TokenRepository) {}

  generateUUIDTokenWithExpiration(defaultDurationMs: number = 3600 * 1000): {
    token: string;
    expires: Date;
  } {
    const durationMs = defaultDurationMs <= 0 ? 3600 * 1000 : defaultDurationMs;
    const token = uuidv4();
    const expires = new Date(Date.now() + durationMs);
    return { token, expires };
  }

  async deleteVerificationToken(id: string) {
    return await this.tokenRepository.deleteVerificationToken(id);
  }

  async generateVerificationToken({
    userId,
    email,
  }: { userId: string; email: string }): Promise<CustomVerificationToken> {
    const { token, expires } = this.generateUUIDTokenWithExpiration();

    return await this.tokenRepository.generateVerificationToken({
      userId,
      email,
      token,
      expires,
    });
  }

  /**
   * Processes a successful 2FA verification
   *
   * Handles the complete 2FA verification flow in a transaction:
   * 1. Deletes the used 2FA token
   * 2. Removes any existing 2FA confirmations
   * 3. Creates a new 2FA confirmation
   *
   * @throws {PrismaClientKnownRequestError}
   * - If token doesn't exist
   * - If user doesn't exist
   * - If database transaction fails
   */
  async consumeTwoFactorToken(token: string, userId: string): Promise<void> {
    await this.tokenRepository.consumeTwoFactorToken(token, userId);
  }

  async generateTwoFactorToken(userId: string, email: string) {
    const token = crypto.randomInt(100_000, 1_000_000).toString();
    const expires = new Date(Date.now() + 3600 * 1000); // 1hr
    return await this.tokenRepository.generateTwoFactorToken({
      userId,
      email,
      token,
      expires,
    });
  }

  async getTwoFactorTokenByEmail(email: string) {
    return await this.tokenRepository.getTwoFactorTokenByEmail(email);
  }
}
