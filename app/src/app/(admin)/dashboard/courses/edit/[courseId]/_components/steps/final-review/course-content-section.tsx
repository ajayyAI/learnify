'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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

const HOURS_REGEX = /(\d+)h/;
const MINUTES_REGEX = /(\d+)m/;
const TIME_FORMAT_REGEX = /^(\d+):(\d+)$/;

const CourseContentSection: React.FC = () => {
  const { form, navigateToStep } = useCourseForm();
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
    let totalSeconds = 0;
    let videoLessons = 0;
    let lessonsWithDuration = 0;

    formData.curriculum.chapters.forEach((chapter) => {
      // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: no
      chapter.lessons.forEach((lesson) => {
        if (lesson.contentType === 'VIDEO') {
          videoLessons++;
          // Handle different duration formats
          if (lesson.duration) {
            lessonsWithDuration++;
            // If it's already formatted (e.g., "10m", "1h 30m"), parse it
            if (typeof lesson.duration === 'string') {
              const durationStr = lesson.duration.trim();

              // Handle "1h 30m" format
              const hoursMatch = durationStr.match(HOURS_REGEX);
              const minutesMatch = durationStr.match(MINUTES_REGEX);

              if (hoursMatch) {
                totalSeconds += Number.parseInt(hoursMatch[1]) * 3600;
              }
              if (minutesMatch) {
                totalSeconds += Number.parseInt(minutesMatch[1]) * 60;
              }

              // If no matches found, try to parse as seconds or other formats
              if (!hoursMatch && !minutesMatch) {
                // Try to parse as seconds
                const seconds = Number.parseInt(durationStr);
                if (Number.isNaN(seconds)) {
                  // Try to parse as "MM:SS" format
                  const timeMatch = durationStr.match(TIME_FORMAT_REGEX);
                  if (timeMatch) {
                    const minutes = Number.parseInt(timeMatch[1]);
                    const seconds = Number.parseInt(timeMatch[2]);
                    if (!Number.isNaN(minutes) && !Number.isNaN(seconds)) {
                      totalSeconds += minutes * 60 + seconds;
                    }
                  }
                } else {
                  totalSeconds += seconds;
                }
              }
            }
          }
        }
      });
    });

    if (videoLessons === 0) return 'No video content';
    if (lessonsWithDuration === 0) return 'Duration not available';

    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);

    if (hours > 0) {
      return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
    }
    return `${minutes}m`;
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
