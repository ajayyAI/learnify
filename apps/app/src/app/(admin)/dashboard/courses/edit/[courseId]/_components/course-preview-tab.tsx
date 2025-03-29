'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@learnify/design-system/components/ui/card';

const CoursePreviewTab = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Course Preview</CardTitle>
        <CardDescription>
          Preview how your course will appear to students
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">
          Course preview features will be implemented here.
        </p>
      </CardContent>
    </Card>
  );
};

export default CoursePreviewTab;
