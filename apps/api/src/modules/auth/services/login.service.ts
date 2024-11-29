import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "src/modules/prisma/prisma.service";

import { LoginDto } from "../dto/login.dto";

@Injectable()
export class LoginService {
  private readonly logger = new Logger(LoginService.name);

  constructor(private readonly prismaService: PrismaService) {}

  /**
   * Main registration flow
   */
  async login(dto: LoginDto) {
    this.logger.log(`Starting login process for email: ${dto.email}`);
    return await this.prismaService.user.findUnique({
      where: {
        email: dto.email,
      },
    });
  }
}
