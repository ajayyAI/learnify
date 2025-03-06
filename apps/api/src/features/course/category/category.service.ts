import { Injectable, Logger } from "@nestjs/common";
import { Category } from "@prisma/client";
import { CategoryRepository } from "./category.repository";
import { CategoryQueryDto } from "./dto/category-query.dto";
import { CreateCategoryDto } from "./dto/create-category.dto";
import { UpdateCategoryDto } from "./dto/update-category.dto";

@Injectable()
export class CategoryService {
  private readonly logger = new Logger(CategoryService.name);

  constructor(private readonly categoryRepository: CategoryRepository) {}

  async create(createCategoryDto: CreateCategoryDto): Promise<Category> {
    this.logger.log(`Creating category with name: ${createCategoryDto.name}`);
    try {
      return await this.categoryRepository.create(createCategoryDto);
    } catch (error) {
      this.logger.error(
        `Failed to create category: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async findAll(
    query: CategoryQueryDto,
  ): Promise<{ data: Category[]; total: number; skip: number; take: number }> {
    this.logger.debug(
      `Fetching categories with query: ${JSON.stringify(query)}`,
    );
    try {
      const { data, total } = await this.categoryRepository.findAll(query);
      return {
        data,
        total,
        skip: query.skip,
        take: query.take,
      };
    } catch (error) {
      this.logger.error(
        `Failed to fetch categories: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async findAllFlat(): Promise<Category[]> {
    this.logger.debug("Fetching all categories as flat list");
    try {
      return await this.categoryRepository.findAllFlat();
    } catch (error) {
      this.logger.error(
        `Failed to fetch flat category list: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async findOne(id: string, includeRelations = false): Promise<Category> {
    this.logger.debug(`Fetching category by ID: ${id}`);
    try {
      return await this.categoryRepository.findOne(id, includeRelations);
    } catch (error) {
      this.logger.error(
        `Failed to fetch category by ID: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async findBySlug(slug: string, includeRelations = false): Promise<Category> {
    this.logger.debug(`Fetching category by slug: ${slug}`);
    try {
      return await this.categoryRepository.findBySlug(slug, includeRelations);
    } catch (error) {
      this.logger.error(
        `Failed to fetch category by slug: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async update(
    id: string,
    updateCategoryDto: UpdateCategoryDto,
  ): Promise<Category> {
    this.logger.log(`Updating category with ID: ${id}`);
    try {
      return await this.categoryRepository.update(id, updateCategoryDto);
    } catch (error) {
      this.logger.error(
        `Failed to update category: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async remove(id: string): Promise<Category> {
    this.logger.log(`Removing category with ID: ${id}`);
    try {
      return await this.categoryRepository.remove(id);
    } catch (error) {
      this.logger.error(
        `Failed to remove category: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async getHierarchy(): Promise<Category[]> {
    this.logger.debug("Fetching category hierarchy");
    try {
      return await this.categoryRepository.getHierarchy();
    } catch (error) {
      this.logger.error(
        `Failed to fetch category hierarchy: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}
