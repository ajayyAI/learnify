import { randomBytes, createHash } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { TokenRepository } from "./token.repository";
import { TVerificationToken } from "./token.types";

// Regex pattern for token validation
const BASE32_PATTERN = /^[a-v0-9]{24}$/;

@Injectable()
export class TokenService {
  private readonly BASE32_ALPHABET = "abcdefghijklmnopqrstuv0123456789";

  constructor(private tokenRepository: TokenRepository) {}

  /**
   * Hash a token using SHA-256
   * @param token - Plain token to hash
   * @returns Hashed token
   */
  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  /**
   * Generate a secure base32 encoded token
   * @param buffer - Random bytes to encode
   * @returns Base32 encoded token
   */
  private base32Encode(buffer: Buffer): string {
    let bits = 0;
    let value = 0;
    let output = "";

    for (const byte of buffer) {
      value = (value << 8) | byte;
      bits += 8;

      while (bits >= 5) {
        output += this.BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
        bits -= 5;
      }
    }

    // Handle remaining bits
    if (bits > 0) {
      output += this.BASE32_ALPHABET[(value << (5 - bits)) & 31];
    }

    // Ensure exactly 24 characters
    while (output.length < 24) {
      output += this.BASE32_ALPHABET[0];
    }

    return output;
  }

  /**
   * Generate a secure token with configurable expiration
   * @param options - Token generation options
   * @returns Token details with both plain and hashed versions
   */
  generateSecureToken({
    durationMs = 1 * 60 * 60 * 1000, // Default 1 hour
    minDurationMs = 15 * 60 * 1000, // Minimum 15 minutes
  }: {
    durationMs?: number;
    minDurationMs?: number;
  }) {
    // Ensure minimum duration
    const effectiveDurationMs = Math.max(durationMs, minDurationMs);

    // Generate 15 random bytes (120 bits of entropy)
    const randomBuffer = randomBytes(15);

    // Generate token
    const plainToken = this.base32Encode(randomBuffer);
    const hashedToken = this.hashToken(plainToken);

    return {
      token: plainToken, // Send to user via email
      hashedToken, // Store this in database
      expires: new Date(Date.now() + effectiveDurationMs),
    };
  }

  /**
   * Validate token format
   * @param token - Token to validate
   * @returns Whether token is valid
   */
  validateTokenFormat(token: string): boolean {
    return BASE32_PATTERN.test(token);
  }

  /**
   * Store a verification token in the database
   * @param data - Token data with user information
   * @param tx - Optional transaction client
   * @returns Stored token
   */
  async storeVerificationToken(
    data: TVerificationToken,
    tx?: Prisma.TransactionClient,
  ) {
    const hashedToken = this.hashToken(data.token);
    return await this.tokenRepository.storeVerificationToken(
      { ...data, token: hashedToken },
      tx,
    );
  }

  /**
   * Find a verification token by its plain token
   * @param token - Plain token received from user
   * @returns Found token or null
   */
  async findVerificationTokenByToken(token: string) {
    const hashedToken = this.hashToken(token);
    return await this.tokenRepository.findVerificationTokenByToken(hashedToken);
  }

  async deleteVerificationToken(token: string) {
    const hashedToken = this.hashToken(token);
    return await this.tokenRepository.deleteVerificationToken(hashedToken);
  }

  async findVerificationTokenByEmail(email: string) {
    return await this.tokenRepository.findVerificationTokenWithEmail(email);
  }

  async deletePasswordResetToken(token: string) {
    const hashedToken = this.hashToken(token);
    return await this.tokenRepository.deletePasswordResetToken(hashedToken);
  }

  async findPasswordResetToken(token: string) {
    const hashedToken = this.hashToken(token);
    return await this.tokenRepository.findPasswordResetToken(hashedToken);
  }
}
