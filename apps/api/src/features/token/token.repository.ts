import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { TVerificationToken } from "./token.types";

@Injectable()
export class TokenRepository {
  constructor(private prisma: PrismaService) {}

  async storeVerificationToken(
    data: TVerificationToken,
    tx?: Prisma.TransactionClient,
  ) {
    const prisma = tx || this.prisma;

    // First delete any existing verification tokens for this email
    await prisma.verificationToken.deleteMany({
      where: {
        email: data.email,
      },
    });

    // Then create the new verification token
    return await prisma.verificationToken.create({
      data: {
        token: data.token,
        expires: data.expires,
        email: data.email,
      },
    });
  }

  async findVerificationTokenByToken(token: string) {
    return await this.prisma.verificationToken.findUnique({
      where: {
        token,
      },
    });
  }

  async findVerificationTokenWithEmail(email: string) {
    return await this.prisma.verificationToken.findFirst({
      where: {
        email,
        expires: { gt: new Date() }, // Only retrieve unexpired tokens
      },
    });
  }

  async deleteVerificationToken(token: string) {
    return await this.prisma.verificationToken.delete({
      where: {
        token,
      },
    });
  }

  async deletePasswordResetToken(token: string) {
    return await this.prisma.passwordResetToken.delete({
      where: {
        token,
      },
    });
  }

  async findPasswordResetToken(token: string) {
    return await this.prisma.passwordResetToken.findUnique({
      where: {
        token,
      },
    });
  }
}
