import { Injectable, Logger } from '@nestjs/common';
import { JwtService } from '../jwt/jwt.service';

@Injectable()
export class RefreshTokenService {
  private readonly logger = new Logger(RefreshTokenService.name);

  constructor(private readonly jwtService: JwtService) {}

  async refresh(refreshToken: string) {
    this.logger.log('Refreshing tokens');
    
    try {
      const tokens = await this.jwtService.refreshTokens(refreshToken);
      
      return {
        message: 'Tokens refreshed successfully',
        tokens: {
          ...tokens,
        }
      };
    } catch (error) {
      this.logger.error('Token refresh failed:', error);
      throw error;
    }
  }
}
