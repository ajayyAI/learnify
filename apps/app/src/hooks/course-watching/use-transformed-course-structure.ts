import type { CourseStructure, LessonSummary } from '@learnify/types';
import { useMemo } from 'react';

export interface TransformedLesson extends LessonSummary {
  chapterId: string;
  chapterTitle: string;
  globalIndex: number;
}

export interface TransformedChapter {
  id: string;
  title: string;
  lessons: Array<LessonSummary & { globalIndex: number }>;
  totalDuration: number;
  lessonCount: number;
}

export interface TransformedCourseStructure {
  chapters: TransformedChapter[];
  flattenedLessons: TransformedLesson[];
  lessonMap: Map<string, TransformedLesson>;
  chapterMap: Map<string, TransformedChapter>;
  totalLessons: number;
  lessonSequence: Map<string, number>;
}

export function useTransformedCourseStructure(
  structure?: CourseStructure | null
): TransformedCourseStructure | null {
  return useMemo(() => {
    if (!structure?.chapters?.length) return null;

    const flattenedLessons: TransformedLesson[] = [];
    const chapterMap = new Map<string, TransformedChapter>();
    const lessonMap = new Map<string, TransformedLesson>();

    let globalIndex = 0;

    const chapters = structure.chapters.map((chapter) => {
      const lessons = chapter.lessons.map((lesson) => {
        const lessonWithIndex = {
          ...lesson,
          globalIndex: globalIndex++,
        };

        const transformedLesson: TransformedLesson = {
          ...lesson,
          chapterId: chapter.id,
          chapterTitle: chapter.title,
          globalIndex: lessonWithIndex.globalIndex,
        };

        lessonMap.set(lesson.id, transformedLesson);
        flattenedLessons.push(transformedLesson);

        return lessonWithIndex;
      });

      const transformedChapter: TransformedChapter = {
        id: chapter.id,
        title: chapter.title,
        lessons,
        totalDuration: lessons.reduce(
          (sum, l) => sum + (l.durationSeconds || 0),
          0
        ),
        lessonCount: lessons.length,
      };

      chapterMap.set(chapter.id, transformedChapter);
      return transformedChapter;
    });

    // Create lesson sequence map
    const lessonSequence = new Map<string, number>();
    flattenedLessons.forEach((lesson, index) => {
      lessonSequence.set(lesson.id, index + 1);
    });

    return {
      chapters,
      flattenedLessons,
      lessonMap,
      chapterMap,
      totalLessons: flattenedLessons.length,
      lessonSequence,
    };
  }, [structure]);
}
