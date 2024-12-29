import { Button } from '@learnify/design-system/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@learnify/design-system/components/ui/table';
import { Plus } from 'lucide-react';

const courses = [
  {
    id: 1,
    title: 'Introduction to Web Development',
    instructor: 'John Doe',
    students: 150,
    status: 'Published',
    lastUpdated: '2023-12-28',
  },
  {
    id: 2,
    title: 'Advanced React Patterns',
    instructor: 'Jane Smith',
    students: 89,
    status: 'Draft',
    lastUpdated: '2023-12-27',
  },
  // Add more sample courses as needed
];

export default function CoursesPage() {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-bold text-3xl">Courses</h1>
          <p className="mt-2 text-muted-foreground">
            Manage your courses and their content
          </p>
        </div>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Add Course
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
            </TableRow>
          </TableHeader>
          <TableBody>
            {courses.map((course) => (
              <TableRow key={course.id}>
                <TableCell className="font-medium">{course.title}</TableCell>
                <TableCell>{course.instructor}</TableCell>
                <TableCell>{course.students}</TableCell>
                <TableCell>
                  <span
                    className={`inline-flex rounded-full px-2 py-1 font-medium text-xs ${
                      course.status === 'Published'
                        ? 'bg-success/20 text-success'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {course.status}
                  </span>
                </TableCell>
                <TableCell>{course.lastUpdated}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
