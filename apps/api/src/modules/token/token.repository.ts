import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class TokenRepository {
  constructor(private prisma: PrismaService) {}

  async deleteVerificationToken(id: string) {
    return await this.prisma.customVerificationToken.delete({
      where: { id },
    });
  }
}
