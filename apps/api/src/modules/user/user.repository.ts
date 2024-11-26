import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { v4 as uuidv4 } from 'uuid';

export interface CreateUserData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  ip: string;
}

export interface VerificationTokenResponse {
  id: string;
  token: string;
  email: string;
}

@Injectable()
export class UserRepository {
  constructor(private prisma: PrismaService) {}

  async createUserWithVerification(data: CreateUserData): Promise<VerificationTokenResponse> {
    const token = uuidv4();
    const expiresIn = new Date(Date.now() + 3600 * 1000); // 1 hour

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
            expires: expiresIn,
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
    return this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
  }

  async countUsersByIp(hashedIp: string): Promise<number> {
    return this.prisma.user.count({
      where: { ip: hashedIp },
    });
  }
}
