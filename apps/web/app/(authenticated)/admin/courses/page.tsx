import { fetchClient } from '@/lib/http/fetch-client';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@learnify/design-system/components/ui/table';
import type { Course } from '@learnify/types';
import { Plus } from 'lucide-react';
import Link from 'next/link';

async function getCourses() {
  const res = await fetchClient('/api/v1/courses');
  return res.data.items;
}

export default async function CoursesPage() {
  const courses = await getCourses();

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-bold text-3xl">Courses</h1>
          <p className="mt-2 text-muted-foreground">
            Manage your courses and their content
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/courses/create">
            <Plus className="mr-2 h-4 w-4" />
            Add Course
          </Link>
        </Button>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Instructor</TableHead>
              <TableHead>Students</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Last Updated</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {courses.map((course: Course) => (
              <TableRow key={course.id}>
                <TableCell className="font-medium">{course.title}</TableCell>
                <TableCell>{course.instructor.name}</TableCell>
                <TableCell>{course.enrollmentCount}</TableCell>
                <TableCell>
                  <span
                    className={`inline-flex rounded-full px-2 py-1 font-medium text-xs ${
                      course.status === 'PUBLISHED'
                        ? 'bg-success/20 text-success'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {course.status}
                  </span>
                </TableCell>
                <TableCell>
                  {new Date(course.updatedAt).toLocaleDateString()}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/admin/courses/${course.id}/edit`}>
                        Edit
                      </Link>
                    </Button>
                    {course.status === 'PUBLISHED' ? (
                      <form
                        action={`/api/v1/courses/${course.id}/unpublish`}
                        method="POST"
                      >
                        <Button variant="outline" size="sm" type="submit">
                          Unpublish
                        </Button>
                      </form>
                    ) : (
                      <form
                        action={`/api/v1/courses/${course.id}/publish`}
                        method="POST"
                      >
                        <Button variant="outline" size="sm" type="submit">
                          Publish
                        </Button>
                      </form>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
