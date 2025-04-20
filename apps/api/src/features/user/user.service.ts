import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable, Logger } from "@nestjs/common";
import type { User } from "@learnify/types";
import { SearchUserDto } from "./dto/search-user.dto";

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Search users by name or email
   */
  async search(dto: SearchUserDto): Promise<User[]> {
    const { q, skip, take } = dto;
    const skipVal = skip ?? 0;
    const takeVal = take ?? 10;
    this.logger.log(
      `Searching users: q=${q}, skip=${skipVal}, take=${takeVal}`,
    );
    if (!q) {
      return [];
    }
    const usersRaw = await this.prisma.user.findMany({
      where: {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
        ],
      },
      skip: skipVal,
      take: takeVal,
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        role: true,
        isActive: true,
        emailVerified: true,
        bio: true,
        headline: true,
        website: true,
        socialLinks: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { enrollments: true, coursesCreated: true } },
      },
    });

    return usersRaw.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      image: u.image,
      role: u.role,
      isActive: u.isActive,
      emailVerified: u.emailVerified,
      bio: u.bio,
      headline: u.headline,
      website: u.website,
      socialLinks: (u.socialLinks ?? {}) as Record<string, string>,
      createdAt: u.createdAt.toISOString(),
      updatedAt: u.updatedAt.toISOString(),
      enrollmentCount: u._count.enrollments,
      coursesCreated: u._count.coursesCreated,
    }));
  }
}
