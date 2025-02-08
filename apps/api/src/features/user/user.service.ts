import { Injectable } from "@nestjs/common";
import { Prisma, UserRole } from "@prisma/client";
import { hash } from "argon2";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { AuthProvider, TUser } from "../../shared/types/user.types";
import { UserRepository } from "./user.repository";

@Injectable()
export class UserService {
  constructor(
    private userRepository: UserRepository,
    private prisma: PrismaService,
  ) {}

  async findAll({
    skip,
    take,
    role,
    search,
  }: {
    skip: number;
    take: number;
    role?: UserRole;
    search?: string;
  }) {
    const [users, count] = await Promise.all([
      this.prisma.user.findMany({
        skip,
        take,
        where: {
          AND: [
            role ? { role } : {},
            search
              ? {
                  OR: [
                    { name: { contains: search, mode: "insensitive" } },
                    { email: { contains: search, mode: "insensitive" } },
                  ],
                }
              : {},
            { deletedAt: null },
          ],
        },
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.user.count({
        where: {
          AND: [
            role ? { role } : {},
            search
              ? {
                  OR: [
                    { name: { contains: search, mode: "insensitive" } },
                    { email: { contains: search, mode: "insensitive" } },
                  ],
                }
              : {},
            { deletedAt: null },
          ],
        },
      }),
    ]);

    return { items: users, meta: { total: count } };
  }

  async findByEmail(
    email: string,
    returnPassword = false,
  ): Promise<TUser | null> {
    return await this.userRepository.findByEmail(email, returnPassword);
  }

  async findById(id: string): Promise<TUser | null> {
    return await this.userRepository.findById(id);
  }

  async searchInstructors(query: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    return await this.userRepository.searchInstructors(query, skip, limit);
  }

  async update(id: string, data: Prisma.UserUpdateInput) {
    return await this.prisma.user.update({
      where: { id },
      data: {
        role: data.role,
      },
    });
  }

  async create(
    data: {
      email: string;
      password: string;
      name?: string;
      provider: AuthProvider;
    },
    tx?: Prisma.TransactionClient,
  ) {
    const hashedPassword = await hash(data.password);
    return this.userRepository.create(
      {
        ...data,
        password: hashedPassword,
      },
      tx,
    );
  }
}
