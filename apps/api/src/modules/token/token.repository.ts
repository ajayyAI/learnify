import { Injectable } from "@nestjs/common";
import { CustomVerificationToken, TwoFactorToken } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class TokenRepository {
  constructor(private prisma: PrismaService) {}

  async deleteVerificationToken(id: string) {
    return await this.prisma.customVerificationToken.delete({
      where: { id },
    });
  }

  async generateVerificationToken(data: {
    userId: string;
    email: string;
    token: string;
    expires: Date;
  }): Promise<CustomVerificationToken> {
    // First, delete any existing tokens for this email
    await this.prisma.customVerificationToken.deleteMany({
      where: { email: data.email },
    });

    // Then create a new token
    return await this.prisma.customVerificationToken.create({
      data: {
        email: data.email,
        token: data.token,
        expires: data.expires,
        userId: data.userId,
      },
    });
  }

  async consumeTwoFactorToken(token: string, userId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      // Delete the used token
      await tx.twoFactorToken.delete({
        where: { token },
      });

      // Delete any existing confirmations
      await tx.twoFactorConfirmation.deleteMany({
        where: { userId },
      });

      // Create new confirmation
      await tx.twoFactorConfirmation.create({
        data: { userId },
      });
    });
  }

  async generateTwoFactorToken(data: {
    userId: string;
    email: string;
    token: string;
    expires: Date;
  }) {
    const existingToken = await this.getTwoFactorTokenByEmail(data.email);
    if (existingToken) {
      await this.prisma.twoFactorToken.delete({
        where: { id: existingToken.id },
      });
    }

    return await this.prisma.twoFactorToken.create({
      data: {
        userId: data.userId,
        email: data.email,
        token: data.token,
        expires: data.expires,
      },
    });
  }

  async getTwoFactorTokenByEmail(
    email: string,
  ): Promise<TwoFactorToken | null> {
    return await this.prisma.twoFactorToken.findFirst({
      where: { email },
    });
  }
}
