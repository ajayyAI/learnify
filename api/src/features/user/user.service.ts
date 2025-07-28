import { BaseRepository } from '@/core/repositories/base.repository';
import type { User } from '@/core/types';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UserService extends BaseRepository {
  constructor(private readonly prisma: PrismaService) {
    super('UserService');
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
}
