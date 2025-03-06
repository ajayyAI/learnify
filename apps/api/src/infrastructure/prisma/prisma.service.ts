import { AppConfigService } from "@/core/config/config.service";
import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";

export interface PrismaServiceOptions {
  maxRetries?: number;
  slowQueryThreshold?: number;
  enablePerformanceMonitoring?: boolean;
}

export interface TransactionOptions {
  maxWait?: number;
  timeout?: number;
  isolationLevel?: Prisma.TransactionIsolationLevel;
}

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);
  private readonly options: Required<PrismaServiceOptions>;
  private isConnected = false;

  constructor(private readonly configService: AppConfigService) {
    super(PrismaService.createPrismaOptions(configService));
    this.options = this.getDefaultOptions();
    this.setupEventListeners();
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.connect();
    } catch (error) {
      this.logger.error(
        "❌ Database connection error",
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async onModuleDestroy(): Promise<void> {
    try {
      await this.disconnect();
    } catch (error) {
      this.logger.error(
        "❌ Database disconnection error",
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  async connect(): Promise<void> {
    if (this.isConnected) return;

    try {
      await this.$connect();
      await this.$queryRaw(Prisma.sql`SELECT 1`);
      this.isConnected = true;
      this.logger.log("✅ Successfully connected to database");
      this.setupShutdownHooks();
    } catch (error) {
      this.logger.error(
        "Failed to connect to database",
        error instanceof Error ? error.message : String(error),
      );
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (!this.isConnected) return;

    await this.$disconnect();
    this.isConnected = false;
    this.logger.log("🔌 Successfully disconnected from database");
  }

  async transaction<T>(
    fn: (prisma: Prisma.TransactionClient) => Promise<T>,
    options?: TransactionOptions,
  ): Promise<T> {
    this.logger.log("Starting transaction");

    try {
      const result = await this.$transaction(fn, options);
      this.logger.log("Transaction completed successfully");
      return result;
    } catch (error) {
      this.logger.error(
        "Transaction failed",
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async executeRaw<T = unknown>(
    query: string | Prisma.Sql,
    parameters: unknown[] = [],
  ): Promise<T> {
    if (typeof query === "object" && "values" in query) {
      return this.$queryRaw<T>(query);
    }

    if (typeof query === "string") {
      const normalizedQuery = query.trim().toUpperCase();

      if (normalizedQuery.startsWith("SELECT")) {
        return this.$queryRawUnsafe<T>(query, ...parameters);
      }

      return (await this.$executeRawUnsafe(
        query,
        ...parameters,
      )) as unknown as T;
    }

    throw new Error("Invalid query format. Use string or Prisma.Sql.");
  }

  async healthCheck(): Promise<{
    status: "up" | "down";
    responseTime: number;
    timestamp: string;
  }> {
    const start = performance.now();

    try {
      await this.$queryRaw(Prisma.sql`SELECT 1`);
      const responseTime = Math.round(performance.now() - start);

      return {
        status: "up",
        responseTime,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      const responseTime = Math.round(performance.now() - start);
      this.logger.error("Database health check failed", error);

      return {
        status: "down",
        responseTime,
        timestamp: new Date().toISOString(),
      };
    }
  }

  async monitorQueryPerformance<T>(
    callback: () => Promise<T>,
    queryDescription: string,
  ): Promise<T> {
    if (!this.options.enablePerformanceMonitoring) {
      return callback();
    }

    const start = performance.now();

    try {
      return await callback();
    } finally {
      const duration = performance.now() - start;
      const threshold = this.options.slowQueryThreshold;

      if (duration > threshold) {
        this.logger.warn(
          `Slow query detected (${Math.round(duration)}ms): ${queryDescription}`,
        );
      }
    }
  }

  private setupEventListeners(): void {
    this.$on("warn" as never, (e: Prisma.LogEvent) => {
      this.logger.warn(`Database warning: ${e.message}`, e.target);
    });

    this.$on("error" as never, (e: Prisma.LogEvent) => {
      this.logger.error(`Database error: ${e.message}`, e.target);
    });
  }

  private setupShutdownHooks(): void {
    const signals = ["SIGINT", "SIGTERM", "SIGUSR2"] as const;

    for (const signal of signals) {
      // Remove existing listeners
      process
        .listeners(signal)
        .filter((listener) => listener.name === "prismaShutdownHook")
        .forEach((listener) => process.removeListener(signal, listener));

      // Add new listener
      const shutdownHook = async () => {
        this.logger.log(
          `${signal} received, closing database connections gracefully`,
        );
        await this.disconnect();
      };

      Object.defineProperty(shutdownHook, "name", {
        value: "prismaShutdownHook",
      });
      process.once(signal, shutdownHook);
    }
  }

  private getDefaultOptions(): Required<PrismaServiceOptions> {
    return {
      maxRetries: 3,
      slowQueryThreshold: 200,
      enablePerformanceMonitoring: true,
    };
  }

  private static createPrismaOptions(
    configService: AppConfigService,
  ): Prisma.PrismaClientOptions {
    const isProd = process.env.NODE_ENV === "production";

    return {
      log: [
        { level: "warn", emit: "event" },
        { level: "error", emit: "event" },
      ],
      datasources: {
        db: {
          url: configService.get("DATABASE_URL"),
        },
      },
      ...(isProd && {
        connectionLimit: configService.get("DATABASE_CONNECTION_LIMIT") || 10,
      }),
    };
  }
}
