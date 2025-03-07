import { Injectable, Logger } from "@nestjs/common";
import { CourseRepository } from "./course.repository";

@Injectable()
export class CourseService {
  private readonly logger = new Logger(CourseService.name);

  constructor(private readonly courseRepository: CourseRepository) {}
}
