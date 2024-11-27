import { Module } from "@nestjs/common";
import { TokenModule } from "../token/token.module";
import { UserRepository } from "./user.repository";
import { UserService } from "./user.service";

@Module({
  imports: [TokenModule],
  providers: [UserService, UserRepository],
  exports: [UserService],
})
export class UserModule {}
