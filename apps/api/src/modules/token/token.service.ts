import { Injectable } from "@nestjs/common";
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
}
