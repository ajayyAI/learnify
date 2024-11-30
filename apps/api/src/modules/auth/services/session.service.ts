import { Injectable, Logger } from "@nestjs/common";
import { AuthProvider } from "@prisma/client";
import { PrismaService } from "src/modules/prisma/prisma.service";

export type TSession = {
  userId: string;
  token: string;
  expires?: Date;
  userAgent?: string;
  ipAddress?: string;
};

@Injectable()
export class SessionService {
  private readonly logger = new Logger(SessionService.name);

  constructor(private readonly prismaService: PrismaService) {}

  async createSession(data: TSession) {
    try {
      const session = await this.prismaService.session.create({
        data: {
          userId: data.userId,
          token: data.token,
          expires:
            data.expires || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
          userAgent: data.userAgent,
          ipAddress: data.ipAddress,
        },
      });

      return session;
    } catch (error) {
      this.logger.error(
        `Failed to create session for user ${data.userId}:`,
        error,
      );
      throw error;
    }
  }

  async createOrUpdateAccount(
    userId: string,
    provider: AuthProvider,
    providerAccountId: string,
  ) {
    try {
      return await this.prismaService.account.upsert({
        where: {
          provider_providerAccountId: {
            provider,
            providerAccountId,
          },
        },
        update: {
          updatedAt: new Date(),
        },
        create: {
          userId,
          provider,
          providerAccountId,
        },
      });
    } catch (error) {
      this.logger.error(
        `Failed to create/update account for user ${userId} with provider ${provider}:`,
        error,
      );
      throw error;
    }
  }

  async invalidateUserSessions(userId: string) {
    try {
      await this.prismaService.session.deleteMany({
        where: { userId },
      });
    } catch (error) {
      this.logger.error(
        `Failed to invalidate sessions for user ${userId}:`,
        error,
      );
      throw error;
    }
  }
}
