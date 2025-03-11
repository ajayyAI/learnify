import { PrismaModule } from "@/infrastructure/prisma/prisma.module";
import { Module } from "@nestjs/common";
import { MuxController } from "./mux.controller";
import { MuxWebhookService } from "./services/mux-webhook.service";
import { MuxService } from "./services/mux.service";

@Module({
  imports: [PrismaModule],
  controllers: [MuxController],
  providers: [MuxService, MuxWebhookService],
  exports: [MuxService],
})
export class MuxModule {}
