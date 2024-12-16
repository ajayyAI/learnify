import { BadRequestException, Injectable } from "@nestjs/common";
import slugify from "slugify";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";

@Injectable()
export class SlugService {
  constructor(private readonly prisma: PrismaService) {}

  private generateTimestampSuffix(): string {
    // Get last 4 digits of timestamp + 2 random digits for extra uniqueness
    const timestamp = Date.now().toString().slice(-4);
    const random = Math.floor(10 + Math.random() * 90); // 2 digits (10-99)
    return `${timestamp}${random}`;
  }

  async generateUniqueSlug(
    title: string,
    instructorId: string,
  ): Promise<string> {
    // Normalize the title
    const normalizedTitle = title
      .toLowerCase()
      .replace(/[^\w\s-]/g, '') // Remove special chars except hyphen
      .trim()
      .replace(/\s+/g, '-')     // Replace spaces with hyphens
      .replace(/-+/g, '-');     // Remove consecutive hyphens

    const baseSlug = normalizedTitle.slice(0, 80); // Keep reasonable length for readability

    // Try finding existing slugs with similar pattern
    const existingSlugs = await this.prisma.course.findMany({
      where: {
        instructorId,
        slug: {
          startsWith: baseSlug,
        },
      },
      select: {
        slug: true,
      },
    });

    if (existingSlugs.length === 0) {
      return baseSlug;
    }

    // Generate timestamp-based unique suffix
    const uniqueSuffix = this.generateTimestampSuffix();
    return `${baseSlug}-${uniqueSuffix}`;
  }
}
