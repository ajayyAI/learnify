'use client';

import { cn } from '@/lib/utils';
import { Eye, Play, FileText, HelpCircle, CheckSquare, Clock } from 'lucide-react';
import type { Chapter } from '../../../store/course-form-store';
import FormSection from '../../forms/form-section';

interface CourseOutlinePreviewProps {
  chapters: Chapter[];
}

const CourseOutlinePreview: React.FC<CourseOutlinePreviewProps> = ({ chapters }) => {
  const getContentTypeIcon = (type: string) => {
    switch (type) {
      case 'VIDEO':
        return Play;
      case 'DOCUMENT':
        return FileText;
      case 'QUIZ':
        return HelpCircle;
      case 'ASSIGNMENT':
        return CheckSquare;
      default:
        return FileText;
    }
  };

  const getTotalLessons = () => {
    return chapters.reduce((total, chapter) => total + chapter.lessons.length, 0);
  };

  const getTotalDuration = () => {
    return chapters.reduce((total, chapter) => {
      return total + chapter.lessons.reduce((chapterTotal, lesson) => {
        if (lesson.duration) {
          const [minutes, seconds] = lesson.duration.split(':').map(Number);
          return chapterTotal + minutes * 60 + seconds;
        }
        return chapterTotal;
      }, 0);
    }, 0);
  };

  const formatDuration = (totalSeconds: number) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const getChapterDuration = (chapter: Chapter) => {
    const totalSeconds = chapter.lessons.reduce((total, lesson) => {
      if (lesson.duration) {
        const [minutes, seconds] = lesson.duration.split(':').map(Number);
        return total + minutes * 60 + seconds;
      }
      return total;
    }, 0);
    return totalSeconds;
  };

  return (
    <div className="sticky top-24">
      <FormSection
        title="Course Outline"
        icon={<Eye size={18} />}
        className="bg-muted/50"
      >
        {/* Course Stats */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-background rounded-lg p-3 text-center">
            <div className="text-lg font-bold text-foreground">{chapters.length}</div>
            <div className="text-xs text-muted-foreground">Chapters</div>
          </div>
          <div className="bg-background rounded-lg p-3 text-center">
            <div className="text-lg font-bold text-foreground">{getTotalLessons()}</div>
            <div className="text-xs text-muted-foreground">Lessons</div>
          </div>
        </div>

        {getTotalDuration() > 0 && (
          <div className="bg-background rounded-lg p-3 text-center mb-6">
            <div className="flex items-center justify-center space-x-2">
              <Clock size={16} className="text-primary" />
              <span className="text-lg font-bold text-foreground">
                {formatDuration(getTotalDuration())}
              </span>
            </div>
            <div className="text-xs text-muted-foreground">Total Duration</div>
          </div>
        )}

        {/* Course Structure */}
        <div className="space-y-4">
          {chapters.length === 0 ? (
            <div className="text-center py-8">
              <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mx-auto mb-3">
                <Eye size={20} className="text-muted-foreground" />
              </div>
              <p className="text-muted-foreground text-sm">
                Course outline will appear here as you add chapters and lessons.
              </p>
            </div>
          ) : (
            chapters.map((chapter, chapterIndex) => (
              <div key={chapter.id} className="bg-background rounded-lg p-3">
                <div className="mb-3">
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-xs font-medium">
                      {chapterIndex + 1}
                    </span>
                    <h4 className="font-medium text-foreground text-sm line-clamp-1">
                      {chapter.title}
                    </h4>
                  </div>
                  
                  <div className="flex items-center space-x-3 text-xs text-muted-foreground ml-8">
                    <span>{chapter.lessons.length} lessons</span>
                    {getChapterDuration(chapter) > 0 && (
                      <span>{formatDuration(getChapterDuration(chapter))}</span>
                    )}
                  </div>
                </div>

                {/* Chapter Lessons */}
                {chapter.lessons.length > 0 && (
                  <div className="space-y-2 ml-8">
                    {chapter.lessons.map((lesson, lessonIndex) => {
                      const ContentIcon = getContentTypeIcon(lesson.contentType);
                      return (
                        <div key={lesson.id} className="flex items-center space-x-2">
                          <div className="w-4 h-4 flex items-center justify-center">
                            <ContentIcon size={12} className="text-muted-foreground" />
                          </div>
                          <span className="text-xs text-foreground line-clamp-1 flex-1">
                            {lesson.title}
                          </span>
                          {lesson.isFreePreview && (
                            <span className="text-xs px-1.5 py-0.5 rounded bg-green-100 text-green-700">
                              Free
                            </span>
                          )}
                          {lesson.duration && (
                            <span className="text-xs text-muted-foreground">
                              {lesson.duration}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Course Completion Info */}
        {chapters.length > 0 && (
          <div className="mt-6 p-3 bg-primary/10 rounded-lg border border-primary/20">
            <div className="text-center">
              <div className="text-sm font-medium text-primary mb-1">
                Course Structure
              </div>
              <div className="text-xs text-muted-foreground">
                {chapters.length} chapters • {getTotalLessons()} lessons
                {getTotalDuration() > 0 && ` • ${formatDuration(getTotalDuration())}`}
              </div>
            </div>
          </div>
        )}
      </FormSection>
    </div>
  );
};

export default CourseOutlinePreview; 