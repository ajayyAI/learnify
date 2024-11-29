import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { TVerificationToken } from "./token.types";
import { Prisma } from "@prisma/client";

@Injectable()
export class TokenRepository {
  constructor(private prisma: PrismaService) {}

  async storeVerificationToken(
    data: TVerificationToken,
    tx?: Prisma.TransactionClient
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
    return await this.prisma.verificationToken.findUnique({
      where: {
        email,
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
}
