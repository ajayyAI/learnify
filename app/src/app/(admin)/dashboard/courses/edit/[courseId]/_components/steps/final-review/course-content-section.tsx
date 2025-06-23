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
    let totalMinutes = 0;

    formData.curriculum.chapters.forEach((chapter) => {
      chapter.lessons.forEach((lesson) => {
        if (lesson.contentType === 'VIDEO' && lesson.duration) {
          const [minutes, seconds] = lesson.duration.split(':').map(Number);
          totalMinutes += minutes + seconds / 60;
        }
      });
    });

    const hours = Math.floor(totalMinutes / 60);
    const minutes = Math.round(totalMinutes % 60);

    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
  };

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
      <div className="mb-6 flex flex-wrap gap-4 rounded-xl border-2 bg-background/30 p-4 backdrop-blur-sm">
        <div className="flex items-center">
          <FileText size={16} className="mr-2 text-muted-foreground" />
          <span className="text-foreground">
            {formData.curriculum.chapters.length} chapters
          </span>
        </div>
        <div className="flex items-center">
          <ListChecks size={16} className="mr-2 text-muted-foreground" />
          <span className="text-foreground">{getTotalLessons()} lessons</span>
        </div>
        <div className="flex items-center">
          <Clock size={16} className="mr-2 text-muted-foreground" />
          <span className="text-foreground">
            {getTotalVideoDuration()} video content
          </span>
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
