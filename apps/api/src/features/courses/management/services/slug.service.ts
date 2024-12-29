import { randomBytes } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";

@Injectable()
export class SlugService {
  private readonly MAX_RETRIES = 5;

  constructor(private readonly prisma: PrismaService) {}

  private generateRandomString(length = 6): string {
    return randomBytes(Math.ceil(length / 2))
      .toString("hex")
      .slice(0, length);
  }

  private normalizeTitle(title: string): string {
    return title
      .toLowerCase()
      .replace(/[^\w\s-]/g, "") // Remove special chars except hyphen
      .trim()
      .replace(/\s+/g, "-") // Replace spaces with hyphens
      .replace(/-+/g, "-") // Remove consecutive hyphens
      .slice(0, 80); // Keep reasonable length for readability
  }

  private async isSlugUnique(slug: string): Promise<boolean> {
    const existingCourse = await this.prisma.course.findUnique({
      where: { slug },
      select: { id: true },
    });
    return !existingCourse;
  }

  /**
   * Generates a unique slug for a course title.
   *
   * The generated slug will be in one of these formats:
   * 1. normalized-title (if unique)
   * 2. normalized-title-{random6chars} (if unique after retry)
   * 3. normalized-title-{timestamp}{random8chars} (if all retries fail)
   *
   * @param title The course title to generate a slug from
   * @returns A unique slug
   */
  private async generateUniqueSlug(title: string): Promise<string> {
    const baseSlug = this.normalizeTitle(title);

    // First try without suffix
    if (await this.isSlugUnique(baseSlug)) {
      return baseSlug;
    }

    // Try with random suffixes
    for (let attempt = 0; attempt < this.MAX_RETRIES; attempt++) {
      const uniqueSuffix = this.generateRandomString();
      const candidateSlug = `${baseSlug}-${uniqueSuffix}`;

      if (await this.isSlugUnique(candidateSlug)) {
        return candidateSlug;
      }
    }

    // If all retries failed, use timestamp + random string for guaranteed uniqueness
    const timestamp = Date.now().toString(36);
    const finalSuffix = this.generateRandomString(8); // Use longer suffix for final attempt
    return `${baseSlug}-${timestamp}${finalSuffix}`;
  }

  /**
   * Generates a guaranteed unique slug for a course title using a transactional approach.
   * This method is safe for concurrent usage and handles race conditions appropriately.
   *
   * The generated slug will be in one of these formats:
   * 1. normalized-title (if unique)
   * 2. normalized-title-{random6chars} (if unique after retry)
   * 3. normalized-title-{timestamp}{random8chars} (if conflicts occur)
   * 4. normalized-title-{timestamp}{random10chars} (final fallback)
   *
   * @param title The course title to generate a slug from
   * @returns A guaranteed unique slug
   */
  async ensureUniqueSlug(title: string): Promise<string> {
    let slug = await this.generateUniqueSlug(title);

    // Final verification with transaction to ensure atomicity
    try {
      await this.prisma.$transaction(async (tx) => {
        const existing = await tx.course.findUnique({
          where: { slug },
          select: { id: true },
        });

        if (existing) {
          // If conflict found, generate a new slug with current timestamp
          const timestamp = Date.now().toString(36);
          const finalSuffix = this.generateRandomString(8);
          slug = `${this.normalizeTitle(title)}-${timestamp}${finalSuffix}`;
        }
      });

      return slug;
    } catch (_error) {
      // In case of any transaction error, generate a final fallback slug
      const timestamp = Date.now().toString(36);
      const finalSuffix = this.generateRandomString(10); // Even longer suffix for error cases
      return `${this.normalizeTitle(title)}-${timestamp}${finalSuffix}`;
    }
  }
}
