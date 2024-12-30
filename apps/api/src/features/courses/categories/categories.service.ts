import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import slugify from "slugify";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { CreateCategoryDto } from "./dto/create-category.dto";
import { UpdateCategoryDto } from "./dto/update-category.dto";

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateCategoryDto) {
    const slug = slugify(dto.name, { lower: true, strict: true });

    return await this.prisma.courseCategory.create({
      data: {
        name: dto.name,
        slug,
        description: dto.description,
      },
    });
  }

  async findAll({ skip, take }: { skip: number; take: number }) {
    const [categories, count] = await Promise.all([
      this.prisma.courseCategory.findMany({
        orderBy: { name: "asc" },
        skip,
        take,
      }),
      this.prisma.courseCategory.count(),
    ]);

    return { items: categories, meta: { total: count } };
  }

  async findOne(id: number) {
    const category = await this.prisma.courseCategory.findUnique({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }

    return category;
  }

  async update(id: number, dto: UpdateCategoryDto) {
    const category = await this.prisma.courseCategory.findUnique({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }

    const data: Prisma.CourseCategoryUpdateInput = {
      ...(dto.name && {
        name: dto.name,
        slug: slugify(dto.name, { lower: true, strict: true }),
      }),
      ...(dto.description !== undefined && {
        description: dto.description,
      }),
    };

    return await this.prisma.courseCategory.update({
      where: { id },
      data,
    });
  }

  async remove(id: number) {
    const category = await this.prisma.courseCategory.findUnique({
      where: { id },
      include: { courses: { select: { id: true }, take: 1 } },
    });

    if (!category) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }

    if (category.courses.length > 0) {
      throw new Error("Cannot delete category with associated courses");
    }

    return await this.prisma.courseCategory.delete({
      where: { id },
    });
  }
}
