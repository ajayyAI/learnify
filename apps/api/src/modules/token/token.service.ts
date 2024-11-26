import { Injectable } from "@nestjs/common";
import { CustomVerificationToken } from "@prisma/client";
import { v4 as uuidv4 } from "uuid";
import { TokenRepository } from "./token.repository";

@Injectable()
export class TokenService {
  constructor(private tokenRepository: TokenRepository) {}

  async deleteVerificationToken(id: string) {
    return await this.tokenRepository.deleteVerificationToken(id);
  }

  async generateVerificationToken({
    userId,
    email,
  }: { userId: string; email: string }): Promise<CustomVerificationToken> {
    const token = uuidv4();
    // biome-ignore lint/complexity/useDateNow: <explanation>
    const expires = new Date(new Date().getTime() + 3600 * 1000); // 1hr

    return await this.tokenRepository.generateVerificationToken({
      userId,
      email,
      token,
      expires,
    });
  }
}
