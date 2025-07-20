import { isEqual } from 'lodash';
import type { CourseFormData } from '../schema';
import type { ChangedLessonContent, CourseSection } from './types';

/**
 * Change detection utilities for course form
 */
export class ChangeDetector {
  private sectionBaselines: {
    courseInfo?: CourseFormData['courseInfo'];
    pricing?: CourseFormData['pricing'];
    curriculum?: CourseFormData['curriculum'];
    instructor?: CourseFormData['instructor'];
  } = {};

  private contentBaselines = new Map<
    string,
    { body: string; format: string }
  >();

  /**
   * Set the baseline data for change detection
   */
  setBaselines(courseData: CourseFormData) {
    this.sectionBaselines = {
      courseInfo: structuredClone(courseData.courseInfo),
      pricing: structuredClone(courseData.pricing),
      curriculum: structuredClone(courseData.curriculum),
      instructor: structuredClone(courseData.instructor),
    };

    // Initialize content baselines
    this.contentBaselines.clear();
    courseData.curriculum.chapters.forEach((chapter) => {
      chapter.lessons.forEach((lesson) => {
        if (
          lesson.id &&
          lesson.contentType === 'DOCUMENT' &&
          lesson.content?.contentType === 'DOCUMENT'
        ) {
          this.contentBaselines.set(lesson.id, {
            body: lesson.content.body || '',
            format: lesson.content.format || 'html',
          });
        }
      });
    });
  }

  /**
   * Check if form has unsaved changes
   */
  checkIsDirty(currentData: CourseFormData): boolean {
    const hasInfoChanges = !isEqual(
      currentData.courseInfo,
      this.sectionBaselines.courseInfo
    );
    const hasPricingChanges = !isEqual(
      currentData.pricing,
      this.sectionBaselines.pricing
    );
    const hasInstructorChanges = !isEqual(
      currentData.instructor,
      this.sectionBaselines.instructor
    );

    // For curriculum, check structure including resources (but not document content)
    const hasCurriculumChanges =
      this.hasCurriculumStructureChanges(currentData);

    // Check document content changes
    const hasContentChanges = this.hasDocumentContentChanges(currentData);

    return (
      hasInfoChanges ||
      hasPricingChanges ||
      hasInstructorChanges ||
      hasCurriculumChanges ||
      hasContentChanges
    );
  }

  /**
   * Get changed sections
   */
  getChangedSections(currentData: CourseFormData): CourseSection[] {
    const changedSections: CourseSection[] = [];

    if (!isEqual(currentData.courseInfo, this.sectionBaselines.courseInfo)) {
      changedSections.push('courseInfo');
    }
    if (!isEqual(currentData.pricing, this.sectionBaselines.pricing)) {
      changedSections.push('pricing');
    }
    if (!isEqual(currentData.instructor, this.sectionBaselines.instructor)) {
      changedSections.push('instructor');
    }

    if (this.hasCurriculumStructureChanges(currentData)) {
      changedSections.push('curriculum');
    }

    return changedSections;
  }

  /**
   * Get changed lesson content
   */
  getChangedLessonContent(currentData: CourseFormData): ChangedLessonContent[] {
    const changedLessons: ChangedLessonContent[] = [];

    currentData.curriculum.chapters.forEach((chapter) => {
      chapter.lessons.forEach((lesson) => {
        if (
          lesson.id &&
          lesson.contentType === 'DOCUMENT' &&
          lesson.content?.contentType === 'DOCUMENT'
        ) {
          const currentContent = {
            body: lesson.content.body || '',
            format: 'html' as const,
          };
          const baseline = this.contentBaselines.get(lesson.id);

          if (!baseline || !isEqual(currentContent, baseline)) {
            changedLessons.push({
              lessonId: lesson.id,
              ...currentContent,
            });
          }
        }
      });
    });

    return changedLessons;
  }

  /**
   * Update content baselines for specific lessons
   */
  updateContentBaselines(changedLessons: ChangedLessonContent[]) {
    changedLessons.forEach((lesson) => {
      this.contentBaselines.set(lesson.lessonId, {
        body: lesson.body,
        format: lesson.format,
      });
    });
  }

  /**
   * Check if curriculum structure has changed (excluding document content)
   */
  private hasCurriculumStructureChanges(currentData: CourseFormData): boolean {
    const currentStructure = {
      chapters: currentData.curriculum.chapters.map((chapter) => ({
        ...chapter,
        lessons: chapter.lessons.map((lesson) => ({
          ...lesson,
          content:
            lesson.contentType === 'DOCUMENT' ? undefined : lesson.content,
          resources: lesson.resources,
        })),
      })),
    };

    const baselineStructure = this.sectionBaselines.curriculum
      ? {
          chapters: this.sectionBaselines.curriculum.chapters.map(
            (chapter) => ({
              ...chapter,
              lessons: chapter.lessons.map((lesson) => ({
                ...lesson,
                content:
                  lesson.contentType === 'DOCUMENT'
                    ? undefined
                    : lesson.content,
                resources: lesson.resources,
              })),
            })
          ),
        }
      : { chapters: [] };

    return !isEqual(currentStructure, baselineStructure);
  }

  /**
   * Check if document content has changed
   */
  private hasDocumentContentChanges(currentData: CourseFormData): boolean {
    for (const chapter of currentData.curriculum.chapters) {
      for (const lesson of chapter.lessons) {
        if (
          lesson.id &&
          lesson.contentType === 'DOCUMENT' &&
          lesson.content?.contentType === 'DOCUMENT'
        ) {
          const currentContent = {
            body: lesson.content.body || '',
            format: lesson.content.format || 'html',
          };
          const baseline = this.contentBaselines.get(lesson.id);
          if (!baseline || !isEqual(currentContent, baseline)) {
            return true;
          }
        }
      }
    }
    return false;
  }
}
