import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { AuthProvider } from "./user.types";

@Injectable()
export class UserRepository {
  constructor(private prisma: PrismaService) {}

  async findByEmail(email: string, returnPassword = false) {
    return await this.prisma.user.findUnique({
      where: {
        email: email.toLowerCase(),
      },
      select: {
        id: true,
        email: true,
        name: true,
        image: true,
        emailVerified: true,
        role: true,
        createdAt: true,
        password: returnPassword
      },
    });
  }

  async create(
    data: {
      email: string;
      password: string;
      name?: string;
    },
    tx?: Prisma.TransactionClient,
  ) {
    const prisma = tx || this.prisma;
    return await prisma.user.create({
      data: {
        ...data,
        email: data.email.toLowerCase(),
        accounts: {
          create: {
            provider: AuthProvider.CREDENTIALS,
            providerAccountId: data.email.toLowerCase(),
          },
        },
      },
      select: {
        id: true,
        email: true,
        name: true,
        image: true,
        emailVerified: true,
        role: true,
        createdAt: true,
      },
    });
  }
}
