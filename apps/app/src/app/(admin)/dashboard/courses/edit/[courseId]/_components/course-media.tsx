'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@learnify/design-system/components/ui/card';

const CourseMedia = () => {
  return (
    <Card className="mx-auto max-w-6xl">
      <CardHeader>
        <CardTitle>Course Media</CardTitle>
        <CardDescription>
          Upload and manage media for your course
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">
          Media management features will be implemented here.
        </p>
      </CardContent>
    </Card>
  );
};

export default CourseMedia;
