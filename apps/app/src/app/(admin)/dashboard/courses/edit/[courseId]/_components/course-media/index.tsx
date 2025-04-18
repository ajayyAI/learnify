'use client';

import { Loader } from '@/components/global/loader';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@learnify/design-system/components/ui/card';
import { Separator } from '@learnify/design-system/components/ui/separator';
import type { Course } from '@learnify/types';
import { PromoVideoUpload } from './promo-video-upload';
import { ThumbnailUpload } from './thumbnail-upload';

// Extend the Course type to include promoVideo property
type ExtendedCourse = Course & {
  promoVideo?: {
    id: string;
    fileName: string;
    mimeType: string;
    duration?: number;
    status?: string;
    type: string;
    createdAt: string;
    muxPlaybackId?: string;
    muxAssetId?: string;
  };
};

/**
 * CourseMedia component for managing course thumbnail and promo video uploads
 */
const CourseMedia = ({
  course,
  isLoading,
}: { course: ExtendedCourse; isLoading: boolean }) => {
  const courseId = course.id;

  if (isLoading) {
    return (
      <Card className="mx-auto max-w-6xl">
        <CardContent className="flex h-[300px] items-center justify-center">
          <Loader loading={true}>Loading course media...</Loader>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mx-auto max-w-6xl">
      <CardHeader>
        <CardTitle>Course Media</CardTitle>
        <CardDescription>
          Upload and manage media for your course
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <h3 className="mb-2 font-medium text-lg">Course Thumbnail</h3>
          <p className="mb-4 text-muted-foreground text-sm">
            Upload a high-quality image that represents your course (16:9 ratio
            recommended)
          </p>
          <ThumbnailUpload
            className="max-w-md"
            courseId={courseId}
            courseTitle={course?.title}
            currentThumbnailUrl={course?.thumbnailUrl || undefined}
          />
        </div>

        <Separator className="my-6" />

        <div>
          <h3 className="mb-2 font-medium text-lg">Promotional Video</h3>
          <p className="mb-4 text-muted-foreground text-sm">
            Upload a short promotional video to showcase your course (2-3
            minutes recommended)
          </p>
          <PromoVideoUpload
            className="max-w-md"
            courseId={courseId}
            courseTitle={course?.title}
            promoVideo={course?.promoVideo}
          />
        </div>
      </CardContent>
    </Card>
  );
};

export default CourseMedia;
