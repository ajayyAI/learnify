import type { Course } from '@learnify/types/src/course';

interface CourseCardProps {
  course: Course;
}

export function CourseCard({ course }: CourseCardProps) {
  return <div>{course.title}</div>;
}
