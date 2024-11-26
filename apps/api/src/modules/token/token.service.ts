import { Injectable } from '@nestjs/common';
import { TokenRepository } from './token.repository';

@Injectable()
export class TokenService {
  constructor(
    private tokenRepository: TokenRepository,
  ) {}

  async deleteVerificationToken(id: string) {
    return this.tokenRepository.deleteVerificationToken(id);
  }
}
