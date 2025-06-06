import { BaseRepository } from '@/core/repositories/base.repository';
import type { User } from '@/core/types';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { SearchUserDto } from './dto/search-user.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UserService extends BaseRepository {
  constructor(private readonly prisma: PrismaService) {
    super('UserService');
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
   * Get user profile by ID
   */
  async getUserById(userId: string): Promise<User> {
    this.logger.log(`Getting user profile for userId=${userId}`);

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
   * Get current user's profile
   */
  async getMyProfile(userId: string): Promise<User> {
    return await this.getUserById(userId);
  }

  /**
   * Update user profile
   */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<User> {
    this.logger.log(`Updating profile for userId=${userId}`);

    // Check if user exists
    const existingUser = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!existingUser) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    // Validate that required fields are not being emptied
    if (existingUser.name && (!dto.name || dto.name.trim() === '')) {
      throw new BadRequestException('Name cannot be empty once set');
    }

    // Validate headline and bio if they're being updated
    if (
      dto.headline !== undefined &&
      existingUser.headline &&
      dto.headline === null
    ) {
      throw new BadRequestException('Headline cannot be removed once set');
    }

    if (dto.bio !== undefined && existingUser.bio && dto.bio === null) {
      throw new BadRequestException('Bio cannot be removed once set');
    }

    // Update user profile
    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: {
        name: dto.name !== undefined ? dto.name.trim() : undefined,
        headline:
          dto.headline !== undefined
            ? dto.headline === null
              ? null
              : dto.headline.trim()
            : undefined,
        bio: dto.bio !== undefined ? dto.bio : undefined,
        website:
          dto.website !== undefined
            ? dto.website === null
              ? null
              : dto.website.trim()
            : undefined,
        socialLinks:
          dto.socialLinks !== undefined
            ? dto.socialLinks === null
              ? Prisma.JsonNull
              : dto.socialLinks
            : undefined,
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
        socialLinks: true,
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
      socialLinks: (updatedUser.socialLinks ?? {}) as Record<string, string>,
      createdAt: updatedUser.createdAt.toISOString(),
      updatedAt: updatedUser.updatedAt.toISOString(),
      enrollmentCount: updatedUser._count.enrollments,
      coursesCreated: updatedUser._count.coursesCreated,
    };
  }

  /**
   * Get all users for admin dashboard with pagination
   * @param skip Number of records to skip
   * @param take Number of records to return
   * @returns Paginated response of users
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
   * Update user by ID (admin only)
   * @param userId User ID
   * @param dto Update user DTO
   * @returns Updated user
   */
  async updateUser(userId: string, dto: UpdateUserDto): Promise<User> {
    // Check if user exists
    const existingUser = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    if (!existingUser) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    // Prevent changing ADMIN role - this check is no longer needed as we've excluded
    if (existingUser.role === 'ADMIN' && dto.role) {
      throw new BadRequestException('Cannot change role of an admin user');
    }

    // Update user in database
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

    // Return user with properly typed role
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
