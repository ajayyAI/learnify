'use client';
import type { Chapter } from '@/hooks/course-form/schema';
import { useAdminCourse } from '@/hooks/course-form/use-admin-course';
import { formatDuration, parseDurationToSeconds } from '@/utils/course-utils';
import {
  AlertCircle,
  BookOpen,
  CheckCircle,
  Clock,
  DollarSign,
  Eye,
  FileText,
  Play,
  Users,
} from 'lucide-react';
import type React from 'react';
import { useCourseForm } from '../../shared/course-edit/form-context';
import FormSection from '../../shared/form-section';

interface CourseOutlinePreviewProps {
  chapters: Chapter[];
}

const CourseOutlinePreview: React.FC<CourseOutlinePreviewProps> = ({
  chapters,
}) => {
  const { form, courseId } = useCourseForm();
  const { data: courseData } = useAdminCourse(courseId);

  // Watch pricing data
  const pricing = form.watch('pricing');

  const getContentTypeIcon = (type: string) => {
    switch (type) {
      case 'VIDEO':
        return Play;
      case 'DOCUMENT':
        return FileText;
      default:
        return FileText;
    }
  };

  const getTotalLessons = () => {
    return chapters.reduce(
      (total, chapter) => total + chapter.lessons.length,
      0
    );
  };

  const getTotalDuration = () => {
    // Use server statistics if available (most accurate)
    if (courseData?.statistics?.durationSeconds) {
      return courseData.statistics.durationSeconds;
    }

    // Fallback to calculating from form data
    return chapters.reduce((total, chapter) => {
      return (
        total +
        chapter.lessons.reduce((chapterTotal, lesson) => {
          // Use durationFormatted from server response if available
          if (lesson.duration) {
            const totalSeconds = parseDurationToSeconds(lesson.duration);
            return chapterTotal + totalSeconds;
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
  };

  const formatPrice = () => {
    if (pricing?.isFree) return 'Free';

    const currencySymbols = {
      USD: '$',
      EUR: '€',
      GBP: '£',
      INR: '₹',
    };

    const symbol =
      currencySymbols[pricing?.currency as keyof typeof currencySymbols] || '₹';
    const price = pricing?.basePrice || 0;

    return `${symbol}${price.toLocaleString()}`;
  };

  const getFreePreviewCount = () => {
    return chapters.reduce((total, chapter) => {
      return (
        total + chapter.lessons.filter((lesson) => lesson.isFreePreview).length
      );
    }, 0);
  };

  const getContentTypeCount = (type: string) => {
    return chapters.reduce((total, chapter) => {
      return (
        total +
        chapter.lessons.filter((lesson) => lesson.contentType === type).length
      );
    }, 0);
  };

  const getChapterDuration = (chapter: Chapter) => {
    const totalSeconds = chapter.lessons.reduce((total, lesson) => {
      // Use durationFormatted from server response if available
      if (lesson.duration) {
        const lessonSeconds = parseDurationToSeconds(lesson.duration);
        return total + lessonSeconds;
      }

      // Fallback: estimate based on content type
      if (lesson.contentType === 'VIDEO') {
        return total + 300; // Default 5 minutes for video
      }
      if (lesson.contentType === 'DOCUMENT') {
        return total + 180; // Default 3 minutes for document
      }

      return total + 300; // Default 5 minutes
    }, 0);
    return totalSeconds;
  };

  return (
    <FormSection
      title="Course Overview"
      icon={<BookOpen size={18} />}
      className="rounded-xl border-2 bg-card/50 backdrop-blur-sm"
    >
      {/* Course Statistics Grid */}
      <div className="mb-6 grid grid-cols-2 gap-3">
        {/* Chapters */}
        <div className="rounded-xl bg-gradient-to-br from-blue-50 to-blue-100 p-4 text-center backdrop-blur-sm dark:from-blue-900/30 dark:to-blue-800/20">
          <div className="mb-1 flex items-center justify-center">
            <BookOpen size={16} className="text-blue-600 dark:text-blue-400" />
          </div>
          <div className="font-bold text-blue-900 text-lg dark:text-blue-100">
            {chapters.length}
          </div>
          <div className="text-blue-700 text-xs dark:text-blue-300">
            Chapters
          </div>
        </div>

        {/* Lessons */}
        <div className="rounded-xl bg-gradient-to-br from-green-50 to-green-100 p-4 text-center backdrop-blur-sm dark:from-green-900/30 dark:to-green-800/20">
          <div className="mb-1 flex items-center justify-center">
            <Play size={16} className="text-green-600 dark:text-green-400" />
          </div>
          <div className="font-bold text-green-900 text-lg dark:text-green-100">
            {getTotalLessons()}
          </div>
          <div className="text-green-700 text-xs dark:text-green-300">
            Lessons
          </div>
        </div>

        {/* Duration */}
        <div className="rounded-xl bg-gradient-to-br from-purple-50 to-purple-100 p-4 text-center backdrop-blur-sm dark:from-purple-900/30 dark:to-purple-800/20">
          <div className="mb-1 flex items-center justify-center">
            <Clock size={16} className="text-purple-600 dark:text-purple-400" />
          </div>
          <div className="font-bold text-lg text-purple-900 dark:text-purple-100">
            {getTotalDuration() > 0 ? formatDuration(getTotalDuration()) : '0m'}
          </div>
          <div className="text-purple-700 text-xs dark:text-purple-300">
            Duration
          </div>
        </div>

        {/* Price */}
        <div className="rounded-xl bg-gradient-to-br from-orange-50 to-orange-100 p-4 text-center backdrop-blur-sm dark:from-orange-900/30 dark:to-orange-800/20">
          <div className="mb-1 flex items-center justify-center">
            <DollarSign
              size={16}
              className="text-orange-600 dark:text-orange-400"
            />
          </div>
          <div className="font-bold text-lg text-orange-900 dark:text-orange-100">
            {formatPrice()}
          </div>
          <div className="text-orange-700 text-xs dark:text-orange-300">
            Price
          </div>
        </div>
      </div>

      {/* Content Breakdown */}
      {getTotalLessons() > 0 && (
        <div className="mb-6 rounded-xl bg-gradient-to-r from-gray-50 to-gray-100 p-4 backdrop-blur-sm dark:from-gray-900/30 dark:to-gray-800/20">
          <h4 className="mb-3 flex items-center space-x-2 font-medium text-foreground text-sm">
            <Users size={14} className="text-primary" />
            <span>Content Breakdown</span>
          </h4>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Play size={12} className="text-blue-500" />
                <span className="text-muted-foreground text-sm">Videos</span>
              </div>
              <span className="font-medium text-foreground text-sm">
                {getContentTypeCount('VIDEO')}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <FileText size={12} className="text-green-500" />
                <span className="text-muted-foreground text-sm">Articles</span>
              </div>
              <span className="font-medium text-foreground text-sm">
                {getContentTypeCount('DOCUMENT')}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Eye size={12} className="text-yellow-500" />
                <span className="text-muted-foreground text-sm">
                  Free Preview
                </span>
              </div>
              <span className="font-medium text-foreground text-sm">
                {getFreePreviewCount()}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Course Structure */}
      <div className="space-y-4">
        <h4 className="font-medium text-foreground text-sm">
          Course Structure
        </h4>

        {chapters.length === 0 ? (
          <div className="py-8 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-background/50 backdrop-blur-sm">
              <BookOpen size={20} className="text-muted-foreground" />
            </div>
            <p className="text-muted-foreground text-sm">
              Course structure will appear here as you add chapters and lessons.
            </p>
          </div>
        ) : (
          <div className="custom-scrollbar max-h-64 space-y-2 overflow-y-auto">
            {chapters.map((chapter, chapterIndex) => (
              <div
                key={chapter.id || `chapter-${chapterIndex}`}
                className="rounded-xl border bg-background/50 p-3 backdrop-blur-sm"
              >
                <div className="mb-2">
                  <div className="mb-1 flex items-center space-x-2">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary/80 font-medium text-[10px] text-primary-foreground">
                      {chapterIndex + 1}
                    </span>
                    <h4 className="line-clamp-1 font-medium text-foreground text-sm">
                      {chapter.title}
                    </h4>
                  </div>

                  <div className="ml-7 flex items-center space-x-3 text-muted-foreground text-xs">
                    <span>{chapter.lessons.length} lessons</span>
                    {getChapterDuration(chapter) > 0 && (
                      <span>{formatDuration(getChapterDuration(chapter))}</span>
                    )}
                  </div>
                </div>

                {/* Chapter Lessons */}
                {chapter.lessons.length > 0 ? (
                  <div className="ml-7 space-y-1">
                    {chapter.lessons.map((lesson, lessonIndex) => {
                      const ContentIcon = getContentTypeIcon(
                        lesson.contentType
                      );
                      return (
                        <div
                          key={lesson.id || `lesson-${lessonIndex}`}
                          className="flex items-center space-x-2"
                        >
                          <span className="w-5 font-mono text-[10px] text-muted-foreground">
                            {chapterIndex + 1}.{lessonIndex + 1}
                          </span>
                          <div className="flex h-3 w-3 items-center justify-center">
                            <ContentIcon
                              size={10}
                              className="text-muted-foreground"
                            />
                          </div>
                          <span className="line-clamp-1 flex-1 text-muted-foreground text-xs">
                            {lesson.title}
                          </span>
                          {lesson.isFreePreview && (
                            <Eye size={10} className="text-green-500" />
                          )}
                          {lesson.duration && (
                            <span className="text-muted-foreground text-xs">
                              {lesson.duration}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="ml-7 text-muted-foreground text-xs italic">
                    No lessons yet
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Validation Status */}
      <div className="mt-6 rounded-xl border bg-background/30 p-3 backdrop-blur-sm">
        <div className="flex items-center space-x-2">
          {getTotalLessons() > 0 ? (
            <>
              <CheckCircle size={14} className="text-green-500" />
              <span className="font-medium text-green-600 text-sm">
                Ready to proceed
              </span>
            </>
          ) : (
            <>
              <AlertCircle size={14} className="text-yellow-500" />
              <span className="font-medium text-sm text-yellow-600">
                Add at least one lesson to continue
              </span>
            </>
          )}
        </div>
      </div>
    </FormSection>
  );
};

export default CourseOutlinePreview;
