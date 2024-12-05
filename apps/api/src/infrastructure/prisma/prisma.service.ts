import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit() {
    try {
      await this.$connect();
      this.logger.log("✅ Successfully connected to database");
    } catch (error) {
      this.logger.error({ error }, "❌ Database connection error");
      throw error;
    }
  }

  async onModuleDestroy() {
    try {
      await this.$disconnect();
      this.logger.log("🔌 Successfully disconnected from database");
    } catch (error) {
      this.logger.error({ error }, "❌ Database disconnection error");
      throw error;
    }
  }

  async transaction<T>(
    fn: (prisma: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return await this.$transaction(fn);
  }
}
