'use client';

import { getAdminCourses } from '@/app/(server)/actions/course/admin';
import { getCategories } from '@/app/(server)/actions/course/categories';
import { CreateCourseDialog } from '@/components/dialogs/create-course-dialog';
import { Pagination } from '@/components/pagination';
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
import {
  ContentState,
  type Course,
  type CourseCategory,
} from '@learnify/types';
import { Edit2, MoreHorizontal, Trash } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

export default function CoursesPage() {
  const searchParams = useSearchParams();
  const page = Number(searchParams.get('page')) || 1;
  const limit = 10;

  const [categories, setCategories] = useState<CourseCategory[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const [categoriesResponse, coursesResponse] = await Promise.all([
        getCategories(),
        getAdminCourses({
          page,
          limit,
        }),
      ]);

      if (!categoriesResponse.success || !coursesResponse.success) {
        throw new Error(
          categoriesResponse.error?.message || coursesResponse.error?.message
        );
      }

      if (!coursesResponse.data || !categoriesResponse.data) {
        throw new Error('Failed to load data');
      }

      setCategories(categoriesResponse.data.items);
      setCourses(coursesResponse.data.items);
      setTotalItems(coursesResponse.data.meta.totalItems);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const onCourseCreated = useCallback(() => {
    fetchData();
  }, [fetchData]);

  if (error) {
    return (
      <div className="p-4">
        <p className="text-destructive">{error}</p>
      </div>
    );
  }

  const totalPages = Math.ceil(totalItems / limit);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-bold text-3xl tracking-tight">Courses</h2>
          <p className="text-muted-foreground">
            Create and manage your courses here
          </p>
        </div>
        <CreateCourseDialog
          categories={categories}
          onSuccess={onCourseCreated}
        />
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
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center">
                  Loading...
                </TableCell>
              </TableRow>
            ) : courses.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center">
                  No courses found
                </TableCell>
              </TableRow>
            ) : (
              courses.map((course) => (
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
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {!isLoading && courses.length > 0 && (
        <Pagination
          page={page}
          totalPages={totalPages}
          hasNextPage={page < totalPages}
          hasPreviousPage={page > 1}
        />
      )}
    </div>
  );
}
