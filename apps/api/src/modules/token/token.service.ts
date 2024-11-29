import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { v4 as uuidv4 } from "uuid";
import { TokenRepository } from "./token.repository";
import { TVerificationToken } from "./token.types";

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
    tx?: Prisma.TransactionClient,
  ) {
    return await this.tokenRepository.storeVerificationToken(data, tx);
  }

  async deleteVerificationToken(token: string) {
    return await this.tokenRepository.deleteVerificationToken(token);
  }

  async findVerificationTokenByToken(token: string) {
    return await this.tokenRepository.findVerificationTokenByToken(token);
  }

  async findVerificationTokenByEmail(email: string) {
    return await this.tokenRepository.findVerificationTokenWithEmail(email);
  }
}
