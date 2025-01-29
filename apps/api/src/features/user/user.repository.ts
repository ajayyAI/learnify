import { Injectable } from "@nestjs/common";
import { AuthProvider, Prisma } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";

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
        password: returnPassword,
      },
    });
  }

  async findById(id: string) {
    return await this.prisma.user.findUnique({
      where: {
        id: id,
      },
      select: {
        id: true,
        email: true,
        name: true,
        image: true,
        emailVerified: true,
        role: true,
        createdAt: true,
        courseInstructor: {
          select: {
            courseId: true,
            bio: true,
            title: true,
          },
        },
      },
    });
  }

  async searchInstructors(query: string, skip: number, take: number) {
    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where: {
          AND: [
            {
              OR: [
                { name: { contains: query, mode: "insensitive" } },
                { email: { contains: query, mode: "insensitive" } },
              ],
            },
            {
              role: "INSTRUCTOR",
            },
          ],
        },
        select: {
          id: true,
          email: true,
          name: true,
          image: true,
          role: true,
          createdAt: true,
          courseInstructor: {
            select: {
              courseId: true,
              bio: true,
              title: true,
              featured: true,
            },
          },
        },
        orderBy: {
          name: "asc",
        },
        skip,
        take,
      }),
      this.prisma.user.count({
        where: {
          AND: [
            {
              OR: [
                { name: { contains: query, mode: "insensitive" } },
                { email: { contains: query, mode: "insensitive" } },
              ],
            },
            {
              role: "INSTRUCTOR",
            },
          ],
        },
      }),
    ]);

    return {
      items,
      meta: {
        query,
        total,
      },
    };
  }

  // don't provide emailVerified - This function using before email verification
  async create(
    data: {
      email: string;
      password: string;
      name?: string;
      provider: AuthProvider;
    },
    tx?: Prisma.TransactionClient,
  ) {
    const prisma = tx || this.prisma;
    return await prisma.user.create({
      data: {
        email: data.email,
        password: data.password,
        name: data.name,
        accounts: {
          create: {
            provider: data.provider,
            providerAccountId: data.email,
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
