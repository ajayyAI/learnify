import { CourseForm } from '@/app/(authenticated)/admin/courses/create/components/course-form';

export default function CreateCoursePage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-bold text-3xl">Create New Course</h1>
        <p className="mt-2 text-muted-foreground">
          Fill in the course details to create a new course
        </p>
      </div>
      <CourseForm />
    </div>
  );
}
