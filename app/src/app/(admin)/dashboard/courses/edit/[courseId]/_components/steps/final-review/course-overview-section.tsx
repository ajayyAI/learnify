'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAdminCourse } from '@/hooks/course-form/use-admin-course';
import { useCategoryName } from '@/hooks/course-form/use-category-name';
import type { CourseLevel } from '@/types/course';
import {
  formatDuration,
  getCourseLevelLabel,
  parseDurationToSeconds,
} from '@/utils/course-utils';
import { Edit, FileText, Info } from 'lucide-react';
import Image from 'next/image';
import type React from 'react';
import { useCourseForm } from '../../shared/course-edit/form-context';
import FormSection from '../../shared/form-section';

const CourseOverviewSection: React.FC = () => {
  const { form, navigateToStep, courseId } = useCourseForm();
  const { data: courseData } = useAdminCourse(courseId);
  const formData = form.getValues();

  // Get category name from ID
  const { categoryName } = useCategoryName(formData.courseInfo.category);

  // Calculate actual course duration
  const getActualDuration = (): string => {
    // Use server statistics if available (most accurate)
    if (courseData?.statistics?.durationSeconds) {
      return formatDuration(courseData.statistics.durationSeconds);
    }

    // Fallback to calculating from form data
    const chapters = formData.curriculum.chapters || [];
    const totalSeconds = chapters.reduce((total, chapter) => {
      return (
        total +
        chapter.lessons.reduce((chapterTotal, lesson) => {
          // Use durationFormatted from server response if available
          if (lesson.duration) {
            const lessonSeconds = parseDurationToSeconds(lesson.duration);
            return chapterTotal + lessonSeconds;
          }

          // Fallback: estimate based on content type
          if (lesson.contentType === 'VIDEO') {
            return chapterTotal + 300; // Default 5 minutes for video
          }
          if (lesson.contentType === 'DOCUMENT') {
            return chapterTotal + 180; // Default 3 minutes for document
          }

          return chapterTotal + 300; // Default 5 minutes
        }, 0)
      );
    }, 0);

    return totalSeconds > 0
      ? formatDuration(totalSeconds)
      : `${formData.pricing.estimatedDuration} ${formData.pricing.durationUnit}`;
  };

  const handleEditSection = () => {
    navigateToStep('course-info');
  };

  return (
    <FormSection
      title="Course Overview"
      description="Review your course information and details"
      icon={<Info size={20} />}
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
      <div className="flex flex-col gap-6 md:flex-row">
        <div className="w-full md:w-1/3">
          <div className="relative aspect-video overflow-hidden rounded-xl bg-background/30 backdrop-blur-sm">
            {formData.courseInfo.thumbnail ? (
              <Image
                src={
                  formData.courseInfo.thumbnail instanceof File
                    ? URL.createObjectURL(formData.courseInfo.thumbnail)
                    : typeof formData.courseInfo.thumbnail === 'string'
                      ? formData.courseInfo.thumbnail
                      : formData.courseInfo.thumbnail.url || ''
                }
                alt={formData.courseInfo.title}
                fill
                sizes="(min-width: 768px) 33vw, 100vw"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <FileText size={48} className="text-muted-foreground" />
              </div>
            )}
          </div>
        </div>

        <div className="w-full space-y-4 md:w-2/3">
          <h3 className="font-semibold text-foreground text-lg">
            {formData.courseInfo.title || 'Course Title'}
          </h3>
          <p className="text-muted-foreground">
            {formData.courseInfo.subtitle || 'Course Subtitle'}
          </p>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-muted-foreground text-sm">Category</p>
              <p className="text-foreground">{categoryName || 'Not set'}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-sm">Level</p>
              <p className="text-foreground">
                {formData.courseInfo.level
                  ? getCourseLevelLabel(
                      formData.courseInfo.level as CourseLevel
                    )
                  : 'Not set'}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground text-sm">Language</p>
              <p className="text-foreground">
                {formData.courseInfo.language === 'en'
                  ? 'English'
                  : formData.courseInfo.language || 'Not set'}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground text-sm">Duration</p>
              <p className="text-foreground">{getActualDuration()}</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {formData.courseInfo.tags.map((tag, index) => (
              <Badge
                key={index}
                className="rounded-full bg-primary/10 px-3 py-1 text-primary backdrop-blur-sm"
              >
                {tag}
              </Badge>
            ))}
          </div>
        </div>
      </div>
    </FormSection>
  );
};

export default CourseOverviewSection;
