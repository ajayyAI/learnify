'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@learnify/design-system/components/ui/card';

const CourseInstructors = () => {
  return (
    <Card className="mx-auto max-w-6xl">
      <CardHeader>
        <CardTitle>Course Instructors</CardTitle>
        <CardDescription>
          Course instructors will be implemented here.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">
          Course instructors will be implemented here.
        </p>
      </CardContent>
    </Card>
  );
};

export default CourseInstructors;
