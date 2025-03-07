import { Controller } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { CourseService } from "./course.service";

@ApiTags("courses")
@Controller({
  path: "courses",
  version: "1",
})
export class CourseController {
  constructor(private readonly courseService: CourseService) {}
}
