'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@learnify/design-system/components/ui/card';

const CourseChaptersTab = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Course Chapters</CardTitle>
        <CardDescription>
          Organize and manage your course chapters and lessons
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">
          Chapter management features will be implemented here.
        </p>
      </CardContent>
    </Card>
  );
};

export default CourseChaptersTab;
