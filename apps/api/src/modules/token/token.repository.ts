import { Injectable } from "@nestjs/common";
import { CustomVerificationToken } from "@prisma/client";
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
}
