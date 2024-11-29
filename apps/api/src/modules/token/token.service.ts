import { Injectable } from "@nestjs/common";
import { v4 as uuidv4 } from "uuid";
import { TokenRepository } from "./token.repository";
import { TVerificationToken } from "./token.types";
import { Prisma } from "@prisma/client";

@Injectable()
export class TokenService {
  constructor(private tokenRepository: TokenRepository) {}

  generateUUIDTokenAndExpiration(defaultDurationMs: number = 3600 * 1000): {
    token: string;
    expires: Date;
  } {
    const durationMs = defaultDurationMs <= 0 ? 3600 * 1000 : defaultDurationMs;
    const token = uuidv4();
    const expires = new Date(Date.now() + durationMs);
    return { token, expires };
  }

  async storeVerificationToken(
    data: TVerificationToken,
    tx?: Prisma.TransactionClient
  ) {
    return await this.tokenRepository.storeVerificationToken(data, tx);
  }

  async validateVerificationToken(token: string) {
    const verificationToken =
      await this.tokenRepository.findVerificationToken(token);

    if (!verificationToken) {
      return null;
    }

    if (verificationToken.expires < new Date()) {
      await this.tokenRepository.deleteVerificationToken(token);
      return null;
    }

    return verificationToken;
  }

  async deleteVerificationToken(token: string) {
    return await this.tokenRepository.deleteVerificationToken(token);
  }

  async findVerificationToken(token: string) {
    return await this.tokenRepository.findVerificationToken(token);
  }
}
