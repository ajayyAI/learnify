import { BaseRepository } from '@/core/repositories/base.repository';
import type { User } from '@/core/types';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { SearchUserDto } from './dto/search-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UserAdminService extends BaseRepository {
  constructor(private readonly prisma: PrismaService) {
    super('UserAdminService');
  }

  /**
   * Search users by name or email
   */
  async search(dto: SearchUserDto): Promise<Partial<User>[]> {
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
          { name: { contains: q, mode: 'insensitive' } },
          { email: { contains: q, mode: 'insensitive' } },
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

  /**
   * Get user by ID
   */
  async getUserById(userId: string): Promise<User> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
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

    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
      role: user.role,
      isActive: user.isActive,
      emailVerified: user.emailVerified,
      bio: user.bio,
      headline: user.headline,
      website: user.website,
      socialLinks: (user.socialLinks ?? {}) as Record<string, string>,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
      enrollmentCount: user._count.enrollments,
      coursesCreated: user._count.coursesCreated,
    };
  }

  /**
   * Get all users for admin dashboard with pagination
   */
  async getAllUsers(skip?: number, take?: number) {
    const skipVal = skip ? Number.parseInt(String(skip), 10) : 0;
    const takeVal = take ? Number.parseInt(String(take), 10) : 10;

    this.logger.log(`Getting all users: skip=${skipVal}, take=${takeVal}`);

    const [users, totalItems] = await Promise.all([
      this.prisma.user.findMany({
        skip: skipVal,
        take: takeVal,
        orderBy: { createdAt: 'desc' },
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
      }),
      this.prisma.user.count(),
    ]);

    const mappedUsers = users.map((u) => ({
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

    return this.createPaginatedResult(mappedUsers, totalItems, {
      skip: skipVal,
      take: takeVal,
    });
  }

  /**
   * Update user by ID
   */
  async updateUser(userId: string, dto: UpdateUserDto): Promise<User> {
    const existingUser = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    if (!existingUser) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    // Prevent changing ADMIN role
    if (existingUser.role === 'ADMIN' && dto.role) {
      throw new BadRequestException('Cannot change role of an admin user');
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...dto,
      },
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
        createdAt: true,
        updatedAt: true,
        _count: { select: { enrollments: true, coursesCreated: true } },
      },
    });

    return {
      id: updatedUser.id,
      name: updatedUser.name,
      email: updatedUser.email,
      image: updatedUser.image,
      role: updatedUser.role,
      isActive: updatedUser.isActive,
      emailVerified: updatedUser.emailVerified,
      bio: updatedUser.bio,
      headline: updatedUser.headline,
      website: updatedUser.website,
      createdAt: updatedUser.createdAt.toISOString(),
      updatedAt: updatedUser.updatedAt.toISOString(),
      enrollmentCount: updatedUser._count.enrollments,
      coursesCreated: updatedUser._count.coursesCreated,
    };
  }
}
