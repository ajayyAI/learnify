import { getAdminCourses } from '@/app/(server)/actions/course/admin';
import { getCategories } from '@/app/(server)/actions/course/categories';
import { CreateCourseDialog } from '@/components/dialogs/create-course-dialog';
import { Badge } from '@learnify/design-system/components/ui/badge';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@learnify/design-system/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@learnify/design-system/components/ui/table';
import { ContentState } from '@learnify/types';
import { Edit2, MoreHorizontal, Trash } from 'lucide-react';
import Link from 'next/link';

export default async function CoursesPage() {
  const [categoriesResponse, coursesResponse] = await Promise.all([
    getCategories(),
    getAdminCourses(),
  ]);

  if (!categoriesResponse.success || !coursesResponse.success) {
    return (
      <div className="p-4">
        <p className="text-destructive">
          {categoriesResponse.error?.message || coursesResponse.error?.message}
        </p>
      </div>
    );
  }

  // Ensure data exists before destructuring
  if (!coursesResponse.data || !categoriesResponse.data) {
    return (
      <div className="p-4">
        <p className="text-destructive">Failed to load data</p>
      </div>
    );
  }

  const categories = categoriesResponse.data.items;
  const { items: courses } = coursesResponse.data;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-bold text-3xl tracking-tight">Courses</h2>
          <p className="text-muted-foreground">
            Create and manage your courses here
          </p>
        </div>
        <CreateCourseDialog categories={categories} />
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created At</TableHead>
              <TableHead className="w-[100px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {courses.map((course) => (
              <TableRow key={course.id}>
                <TableCell>{course.title}</TableCell>
                <TableCell>
                  {categories.find((c) => c.id === course.categoryId)?.name}
                </TableCell>
                <TableCell>
                  <Badge
                    variant={
                      course.status === ContentState.PUBLISHED
                        ? 'default'
                        : 'secondary'
                    }
                  >
                    {course.status.toLowerCase()}
                  </Badge>
                </TableCell>
                <TableCell>
                  {new Date(course.createdAt).toLocaleDateString()}
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="h-8 w-8 p-0">
                        <span className="sr-only">Open menu</span>
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link href={`/admin/courses/${course.id}/edit`}>
                          <Edit2 className="mr-2 h-4 w-4" />
                          Edit
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem className="text-destructive">
                        <Trash className="mr-2 h-4 w-4" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
