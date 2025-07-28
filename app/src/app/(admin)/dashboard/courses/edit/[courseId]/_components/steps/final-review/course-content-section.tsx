'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAdminCourse } from '@/hooks/course-form/use-admin-course';
import { formatDuration, parseDurationToSeconds } from '@/utils/course-utils';
import {
  BookOpen,
  Clock,
  Edit,
  FileText,
  ListChecks,
  Video,
} from 'lucide-react';
import type React from 'react';
import { useCourseForm } from '../../shared/course-edit/form-context';
import FormSection from '../../shared/form-section';

const CourseContentSection: React.FC = () => {
  const { form, navigateToStep, courseId } = useCourseForm();
  const { data: courseData } = useAdminCourse(courseId);
  const formData = form.getValues();

  const handleEditSection = () => {
    navigateToStep('curriculum-structure');
  };

  const getTotalLessons = () => {
    return formData.curriculum.chapters.reduce(
      (total, chapter) => total + chapter.lessons.length,
      0
    );
  };

  const getTotalVideoDuration = () => {
    // Use server statistics if available (most accurate)
    if (courseData?.statistics?.durationSeconds) {
      return formatDuration(courseData.statistics.durationSeconds);
    }

    // Fallback to calculating from form data
    let totalSeconds = 0;
    let videoLessons = 0;

    formData.curriculum.chapters.forEach((chapter) => {
      chapter.lessons.forEach((lesson) => {
        if (lesson.contentType === 'VIDEO') {
          videoLessons++;
          if (lesson.duration) {
            const lessonSeconds = parseDurationToSeconds(lesson.duration);
            totalSeconds += lessonSeconds;
          } else {
            // Default estimate for video lessons without duration
            totalSeconds += 300; // 5 minutes
          }
        }
      });
    });

    if (videoLessons === 0) return 'No video content';

    return totalSeconds > 0
      ? formatDuration(totalSeconds)
      : 'Duration not available';
  };

  const getContentStats = () => {
    let videoLessons = 0;
    let documentLessons = 0;
    let totalResources = 0;

    formData.curriculum.chapters.forEach((chapter) => {
      chapter.lessons.forEach((lesson) => {
        if (lesson.contentType === 'VIDEO') videoLessons++;
        if (lesson.contentType === 'DOCUMENT') documentLessons++;
        totalResources += lesson.resources?.length || 0;
      });
    });

    return { videoLessons, documentLessons, totalResources };
  };

  const contentStats = getContentStats();

  return (
    <FormSection
      title="Course Content"
      description="Review your curriculum structure and lessons"
      icon={<BookOpen size={20} />}
      className="rounded-xl border-2 bg-card/50 backdrop-blur-sm"
      action={
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleEditSection}
          className="rounded-xl border-2 bg-background/30 backdrop-blur-sm transition-all duration-200 hover:border-primary hover:bg-background/50"
        >
          <Edit size={14} className="mr-1" />
          Edit
        </Button>
      }
    >
      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-xl border-2 bg-background/30 p-4 text-center backdrop-blur-sm">
          <div className="flex items-center justify-center">
            <FileText size={20} className="text-primary" />
          </div>
          <p className="mt-2 font-semibold text-foreground">
            {formData.curriculum.chapters.length}
          </p>
          <p className="text-muted-foreground text-sm">Chapters</p>
        </div>

        <div className="rounded-xl border-2 bg-background/30 p-4 text-center backdrop-blur-sm">
          <div className="flex items-center justify-center">
            <ListChecks size={20} className="text-primary" />
          </div>
          <p className="mt-2 font-semibold text-foreground">
            {getTotalLessons()}
          </p>
          <p className="text-muted-foreground text-sm">Total Lessons</p>
        </div>

        <div className="rounded-xl border-2 bg-background/30 p-4 text-center backdrop-blur-sm">
          <div className="flex items-center justify-center">
            <Video size={20} className="text-primary" />
          </div>
          <p className="mt-2 font-semibold text-foreground">
            {contentStats.videoLessons}
          </p>
          <p className="text-muted-foreground text-sm">Video Lessons</p>
        </div>

        <div className="rounded-xl border-2 bg-background/30 p-4 text-center backdrop-blur-sm">
          <div className="flex items-center justify-center">
            <Clock size={20} className="text-primary" />
          </div>
          <p className="mt-2 font-semibold text-foreground">
            {getTotalVideoDuration()}
          </p>
          <p className="text-muted-foreground text-sm">Video Duration</p>
        </div>
      </div>

      <div className="space-y-6">
        {formData.curriculum.chapters.map((chapter, index) => (
          <div
            key={chapter.id || index}
            className="overflow-hidden rounded-xl border-2"
          >
            <div className="bg-muted/50 p-4">
              <h3 className="font-medium text-foreground">
                Chapter {index + 1}: {chapter.title}
              </h3>
              <p className="mt-1 text-muted-foreground text-sm">
                {chapter.description}
              </p>
            </div>

            <div className="divide-y divide-border">
              {chapter.lessons.map((lesson) => (
                <div
                  key={lesson.id || lesson.title}
                  className="flex items-start justify-between p-4"
                >
                  <div className="flex items-start space-x-3">
                    <div className="mt-1">
                      {lesson.contentType === 'VIDEO' ? (
                        <Video size={16} className="text-primary" />
                      ) : lesson.contentType === 'DOCUMENT' ? (
                        <FileText size={16} className="text-primary" />
                      ) : (
                        <FileText size={16} className="text-primary" />
                      )}
                    </div>
                    <div>
                      <p className="text-foreground">{lesson.title}</p>
                      <p className="mt-1 text-muted-foreground text-sm">
                        {lesson.description}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    {lesson.isFreePreview && (
                      <Badge className="rounded-full bg-green-100 text-green-800 text-xs">
                        Free Preview
                      </Badge>
                    )}
                    {lesson.duration && (
                      <span className="text-muted-foreground text-sm">
                        {lesson.duration}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </FormSection>
  );
};

export default CourseContentSection;
