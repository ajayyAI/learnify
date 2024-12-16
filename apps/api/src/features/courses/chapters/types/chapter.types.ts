import { Chapter } from "@prisma/client";

export type ChapterWithProgress = Chapter & {
  userProgress?: {
    isCompleted: boolean;
    watchTimeSeconds: number;
    lastAccessedAt: Date;
  };
};
