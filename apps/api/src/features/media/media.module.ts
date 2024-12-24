import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { AwsModule } from "../aws/aws.module";
import { MuxService } from "../mux/mux.service";
import { MediaController } from "./media.controller";

@Module({
  imports: [
    AwsModule,
    JwtModule.register({
      global: true,
      signOptions: {
        algorithm: "RS256",
      },
    }),
  ],
  providers: [MuxService],
  controllers: [MediaController],
})
export class MediaModule {}
