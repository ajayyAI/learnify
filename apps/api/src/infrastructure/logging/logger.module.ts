import { Module } from "@nestjs/common";
import { createLoggerModule } from "./logger.config";

@Module({
  imports: [
    createLoggerModule({
      serviceName: "LEARNIFY-API",
      environment: process.env.NODE_ENV || "development",
    }),
  ],
})
export class LoggerModule {}
