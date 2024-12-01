import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "src/modules/prisma/prisma.service";
import { createHash } from "node:crypto";
import { hashValue } from "src/common/utils/hash";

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

  async getSession(sessionToken: string) {
    try {
      const hashedToken = hashValue(sessionToken);
      const session = await this.prismaService.session.findUnique({
        where: {
          token: hashedToken,
        },
      });

      return session;
    } catch (error) {
      this.logger.error("Error getting session:", error);
      throw error;
    }
  }

  async createSession(data: TSession) {
    try {
      const hashedToken = hashValue(data.token);
      const session = await this.prismaService.session.create({
        data: {
          userId: data.userId,
          token: hashedToken, // Store hashed token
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

  async deleteSession(sessionToken: string) {
    try {
      const hashedToken = hashValue(sessionToken);
      const session = await this.prismaService.session.delete({
        where: {
          token: hashedToken,
        },
      });

      return session;
    } catch (error) {
      this.logger.error(`Failed to delete session ${sessionToken}:`, error);
      throw error;
    }
  }

  async updateSession(
    currentToken: string,
    newToken: string,
    expires?: number,
  ) {
    try {
      const hashedCurrentToken = hashValue(currentToken);
      const hashedNewToken = hashValue(newToken);
      const expiryDate = expires
        ? new Date(Date.now() + expires * 1000) // Convert seconds to milliseconds
        : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      const session = await this.prismaService.session.update({
        where: {
          token: hashedCurrentToken,
        },
        data: {
          token: hashedNewToken,
          expires: expiryDate,
        },
      });

      return session;
    } catch (error) {
      this.logger.error(
        `Failed to update session with token ${currentToken}:`,
        error,
      );
      throw error;
    }
  }
}
