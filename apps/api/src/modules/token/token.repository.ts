import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class TokenRepository {
  constructor(private prisma: PrismaService) {}

  async deleteVerificationToken(id: string) {
    return this.prisma.customVerificationToken.delete({
      where: { id },
    });
  }
}
