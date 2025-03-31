import { arrayMove } from '@dnd-kit/sortable';
import type { Chapter } from './types';

export function findSourceIndices(
  chapters: Chapter[],
  activeItemId: string,
  activeChapterId?: string
): { sourceChapterIndex: number; activeLessonIndex: number } | null {
  const activeChapterIndex = activeChapterId
    ? chapters.findIndex((chapter) => chapter.id === activeChapterId)
    : -1;
  const sourceChapter =
    activeChapterIndex !== -1
      ? chapters[activeChapterIndex]
      : chapters.find((chapter) =>
          chapter.lessons.some((lesson) => lesson.id === activeItemId)
        );
  if (!sourceChapter) return null;
  const sourceChapterIndex =
    activeChapterIndex !== -1
      ? activeChapterIndex
      : chapters.findIndex((chapter) => chapter.id === sourceChapter.id);
  const activeLessonIndex = sourceChapter.lessons.findIndex(
    (lesson) => lesson.id === activeItemId
  );
  return { sourceChapterIndex, activeLessonIndex };
}

export function findTargetIndices(
  chapters: Chapter[],
  overItemId: string,
  overChapterId?: string
): { targetChapterIndex: number; overLessonIndex: number } | null {
  const overChapterIndex = overChapterId
    ? chapters.findIndex((chapter) => chapter.id === overChapterId)
    : -1;
  const targetChapter =
    overChapterIndex !== -1
      ? chapters[overChapterIndex]
      : chapters.find((chapter) =>
          chapter.lessons.some((lesson) => lesson.id === overItemId)
        );
  if (!targetChapter) return null;
  const targetChapterIndex =
    overChapterIndex !== -1
      ? overChapterIndex
      : chapters.findIndex((chapter) => chapter.id === targetChapter.id);
  const overLessonIndex = targetChapter.lessons.findIndex(
    (lesson) => lesson.id === overItemId
  );
  return { targetChapterIndex, overLessonIndex };
}

export function handleLessonReorderInSameChapter(
  chapters: Chapter[],
  setChapters: (chapters: Chapter[]) => void,
  sourceChapterIndex: number,
  activeLessonIndex: number,
  overLessonIndex: number
): void {
  const newChapters = [...chapters];
  const newLessons = arrayMove(
    newChapters[sourceChapterIndex].lessons,
    activeLessonIndex,
    overLessonIndex
  ).map((lesson, idx) => ({ ...lesson, displayOrder: idx }));
  newChapters[sourceChapterIndex].lessons = newLessons;
  setChapters(newChapters);
}

export function handleLessonMoveBetweenChapters(
  chapters: Chapter[],
  setChapters: (chapters: Chapter[]) => void,
  sourceChapterIndex: number,
  activeLessonIndex: number,
  targetChapterIndex: number,
  overLessonIndex: number
): void {
  const newChapters = [...chapters];
  const lessonToMove = {
    ...newChapters[sourceChapterIndex].lessons[activeLessonIndex],
  };
  newChapters[sourceChapterIndex].lessons.splice(activeLessonIndex, 1);
  newChapters[sourceChapterIndex].lessons = newChapters[
    sourceChapterIndex
  ].lessons.map((lesson, idx) => ({ ...lesson, displayOrder: idx }));
  newChapters[targetChapterIndex].lessons.splice(
    overLessonIndex,
    0,
    lessonToMove
  );
  newChapters[targetChapterIndex].lessons = newChapters[
    targetChapterIndex
  ].lessons.map((lesson, idx) => ({ ...lesson, displayOrder: idx }));
  setChapters(newChapters);
}

export function handleLessonMoveToChapter(
  chapters: Chapter[],
  setChapters: (chapters: Chapter[]) => void,
  sourceChapterIndex: number,
  activeLessonIndex: number,
  targetChapterIndex: number
): void {
  const newChapters = [...chapters];
  const lessonToMove = {
    ...newChapters[sourceChapterIndex].lessons[activeLessonIndex],
  };
  newChapters[sourceChapterIndex].lessons.splice(activeLessonIndex, 1);
  newChapters[sourceChapterIndex].lessons = newChapters[
    sourceChapterIndex
  ].lessons.map((lesson, idx) => ({ ...lesson, displayOrder: idx }));
  newChapters[targetChapterIndex].lessons.push({
    ...lessonToMove,
    displayOrder: newChapters[targetChapterIndex].lessons.length,
  });
  setChapters(newChapters);
}
