import { Injectable } from "@nestjs/common";
import slugify from "slugify";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";

@Injectable()
export class SlugService {
  constructor(private readonly prisma: PrismaService) {}

  // Utility method to generate a unique slug
  async generateUniqueSlug(
    title: string,
    instructorId: string,
  ): Promise<string> {
    // Base slug generation
    let baseSlug = slugify(title, {
      lower: true,
      strict: true,
      trim: true,
    });

    // If slug is too long, truncate
    baseSlug = baseSlug.slice(0, 150);

    return await this.ensureUniqueSlug(baseSlug, instructorId);
  }

  // Ensure slug uniqueness
  private async ensureUniqueSlug(
    baseSlug: string,
    instructorId: string,
  ): Promise<string> {
    let candidateSlug = baseSlug;
    let counter = 1;

    // Use a transaction to safely check and create unique slug
    return await this.prisma.$transaction(async (prisma) => {
      while (
        await prisma.course.findUnique({
          where: {
            instructorId_slug: {
              instructorId,
              slug: candidateSlug,
            },
          },
        })
      ) {
        // Append counter if slug exists
        candidateSlug = `${baseSlug}-${counter}`;
        counter++;
      }

      return candidateSlug;
    });
  }
}
