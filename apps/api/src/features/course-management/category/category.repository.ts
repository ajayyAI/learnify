import { BaseRepository } from "@/core/repositories/base.repository";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Category, Prisma, PublishStatus } from "@prisma/client";
import { PaginatedResponse } from "@learnify/types";
import slugify from "slugify";
import { CategoryQueryDto } from "./dto/category-query.dto";
import { CreateCategoryDto } from "./dto/create-category.dto";
import { UpdateCategoryDto } from "./dto/update-category.dto";

type CategoryWithCourses = Category & {
  courses: { id: string }[];
  children?: Category[];
};

@Injectable()
export class CategoryRepository extends BaseRepository {
  constructor(private prisma: PrismaService) {
    super("CategoryRepository");
  }

  async create(data: CreateCategoryDto): Promise<Category> {
    const slug = data.slug || slugify(data.name, { lower: true, strict: true });

    const existingCategory = await this.prisma.category.findUnique({
      where: { slug },
    });

    if (existingCategory) {
      throw new ConflictException(
        `Category with slug '${slug}' already exists`,
      );
    }

    if (data.parentId) {
      const parentExists = await this.prisma.category.findUnique({
        where: { id: data.parentId },
      });

      if (!parentExists) {
        throw new NotFoundException(
          `Parent category with ID '${data.parentId}' not found`,
        );
      }
    }

    return this.prisma.category.create({
      data: {
        name: data.name,
        slug,
        description: data.description,
        parentId: data.parentId,
      },
    });
  }

  async findAll(
    params: CategoryQueryDto,
  ): Promise<PaginatedResponse<Category>> {
    const {
      skip = 0,
      take = 10,
      orderByField = "createdAt",
      orderByDirection = "desc",
      parentId,
      includeChildren = false,
    } = params;

    const where: Prisma.CategoryWhereInput = {};

    if (parentId !== undefined) {
      where.parentId = parentId === null ? null : parentId;
    }

    const total = await this.prisma.category.count({ where });

    const query: Prisma.CategoryFindManyArgs = {
      where,
      skip,
      take,
      orderBy: { [orderByField]: orderByDirection },
      include: {
        courses: {
          where: { status: PublishStatus.PUBLISHED },
          select: { id: true },
        },
        ...(includeChildren ? { children: true } : {}),
      },
    };

    const items = (await this.prisma.category.findMany(
      query,
    )) as CategoryWithCourses[];

    const itemsWithCourseCount = items.map((category) => ({
      ...category,
      courseCount: category.courses.length,
    }));

    return this.createPaginatedResult(itemsWithCourseCount, total, {
      skip,
      take,
    });
  }

  async findAllFlat(): Promise<Category[]> {
    return await this.prisma.category.findMany({
      orderBy: { name: "asc" },
    });
  }

  async findOne(id: string, includeRelations = false): Promise<Category> {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: includeRelations
        ? {
            parent: true,
            children: true,
            courses: {
              where: { status: PublishStatus.PUBLISHED },
              select: { id: true, title: true, slug: true },
            },
          }
        : undefined,
    });

    if (!category) {
      throw new NotFoundException(`Category with ID '${id}' not found`);
    }

    return category;
  }

  async findBySlug(slug: string, includeRelations = false): Promise<Category> {
    const category = await this.prisma.category.findUnique({
      where: { slug },
      include: includeRelations
        ? {
            parent: true,
            children: true,
            courses: {
              where: { status: PublishStatus.PUBLISHED },
              select: { id: true, title: true, slug: true },
            },
          }
        : undefined,
    });

    if (!category) {
      throw new NotFoundException(`Category with slug '${slug}' not found`);
    }

    return category;
  }

  async update(id: string, data: UpdateCategoryDto): Promise<Category> {
    await this.findOne(id);

    if (data.slug) {
      const existingCategory = await this.prisma.category.findUnique({
        where: { slug: data.slug },
      });

      if (existingCategory && existingCategory.id !== id) {
        throw new ConflictException(
          `Category with slug '${data.slug}' already exists`,
        );
      }
    }

    if (data.name && !data.slug) {
      data.slug = slugify(data.name, { lower: true, strict: true });

      const existingCategory = await this.prisma.category.findUnique({
        where: { slug: data.slug },
      });

      if (existingCategory && existingCategory.id !== id) {
        data.slug = `${data.slug}-${Date.now()}`;
      }
    }

    if (data.parentId) {
      if (data.parentId === id) {
        throw new BadRequestException("Category cannot be its own parent");
      }

      await this.ensureNoCircularReference(id, data.parentId);
    }

    return this.prisma.category.update({
      where: { id },
      data,
    });
  }

  async remove(id: string): Promise<Category> {
    await this.findOne(id);

    const childrenCount = await this.prisma.category.count({
      where: { parentId: id },
    });

    if (childrenCount > 0) {
      throw new ConflictException(
        "Cannot delete a category that has child categories",
      );
    }

    const coursesCount = await this.prisma.course.count({
      where: { categoryId: id },
    });

    if (coursesCount > 0) {
      throw new ConflictException(
        "Cannot delete a category that has associated courses",
      );
    }

    return this.prisma.category.delete({
      where: { id },
    });
  }

  private async ensureNoCircularReference(
    categoryId: string,
    newParentId: string,
  ): Promise<void> {
    let currentParentId = newParentId;
    const visitedIds = new Set<string>();

    while (currentParentId) {
      if (visitedIds.has(currentParentId)) {
        throw new BadRequestException(
          "Circular reference detected in category hierarchy",
        );
      }

      if (currentParentId === categoryId) {
        throw new BadRequestException(
          "Cannot set a child category as the parent (circular reference)",
        );
      }

      visitedIds.add(currentParentId);

      const parent = await this.prisma.category.findUnique({
        where: { id: currentParentId },
        select: { parentId: true },
      });

      if (!parent) break;
      currentParentId = parent.parentId;
    }
  }
}
