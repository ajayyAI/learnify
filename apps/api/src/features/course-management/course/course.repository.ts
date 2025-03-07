import { BaseRepository } from "@/core/repositories/base.repository";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable } from "@nestjs/common";

@Injectable()
export class CourseRepository extends BaseRepository {
  constructor(private prisma: PrismaService) {
    super("CourseRepository");
  }
}
