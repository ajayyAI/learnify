import { PrismaModule } from "@/infrastructure/prisma/prisma.module";
import { Module, forwardRef } from "@nestjs/common";
import { AssetModule } from "../assets/asset.module";
import { MuxController } from "./mux.controller";
import { MuxWebhookService } from "./services/mux-webhook.service";
import { MuxService } from "./services/mux.service";

@Module({
  imports: [PrismaModule, forwardRef(() => AssetModule)],
  controllers: [MuxController],
  providers: [MuxService, MuxWebhookService],
  exports: [MuxService],
})
export class MuxModule {}
