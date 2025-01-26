import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { MuxService } from "../mux/mux.service";
import { MediaController } from "./media.controller";
import { MediaService } from "./media.service";

@Module({
  imports: [
    JwtModule.register({
      global: true,
      signOptions: {
        algorithm: "RS256",
      },
    }),
  ],
  providers: [MuxService, MediaService],
  controllers: [MediaController],
  exports: [MediaService],
})
export class MediaModule {}
