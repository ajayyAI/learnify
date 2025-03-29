'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@learnify/design-system/components/ui/card';

const CourseMediaTab = () => {
  return (
    <Card>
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

export default CourseMediaTab;
