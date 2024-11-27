import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { TokenService } from "../token/token.service";
import {
  CreateUserData,
  UserLoginAuthData,
  VerificationTokenResponse,
} from "./user.types";

@Injectable()
export class UserRepository {
  constructor(
    private prisma: PrismaService,
    private tokenService: TokenService,
  ) {}

  async createUserWithVerification(
    data: CreateUserData,
  ): Promise<VerificationTokenResponse> {
    const { expires, token } =
      this.tokenService.generateUUIDTokenWithExpiration();

    const newUser = await this.prisma.user.create({
      data: {
        email: data.email,
        password: data.password,
        firstName: data.firstName,
        lastName: data.lastName,
        ip: data.ip,
        customVerificationTokens: {
          create: {
            email: data.email,
            token: token,
            expires: expires,
          },
        },
      },
      select: {
        customVerificationTokens: {
          where: { token },
          select: {
            id: true,
            token: true,
            email: true,
          },
        },
      },
    });

    const [verificationToken] = newUser.customVerificationTokens;
    return verificationToken;
  }

  async findUserByEmail(email: string) {
    return await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
  }

  async countUsersByIp(hashedIp: string): Promise<number> {
    return await this.prisma.user.count({
      where: { ip: hashedIp },
    });
  }

  async getUserLoginAuthData(email: string): Promise<UserLoginAuthData> {
    const now = new Date();
    const userData = await this.prisma.user.findUnique({
      where: { email },
      include: {
        customVerificationTokens: {
          where: {
            expires: { gt: now },
          },
          orderBy: {
            expires: "desc",
          },
          select: {
            id: true,
            token: true,
            expires: true,
          },
        },
        twoFactorTokens: {
          where: {
            expires: { gt: now },
          },
          orderBy: {
            expires: "desc",
          },
          select: {
            id: true,
            token: true,
            expires: true,
          },
        },
        twoFactorConfirmation: {
          select: {
            id: true,
          },
        },
      },
    });

    if (!userData) {
      return {
        user: null,
        activeCustomVerificationToken: null,
        activeTwoFactorToken: null,
      };
    }

    const [customVerificationToken] = userData.customVerificationTokens;
    const [twoFactorToken] = userData.twoFactorTokens;

    return {
      user: userData,
      activeCustomVerificationToken: customVerificationToken || null,
      activeTwoFactorToken: twoFactorToken || null,
    };
  }
}
