import { Chapter, Module } from "@prisma/client";

export interface ModuleWithChapters extends Module {
  chapters: Chapter[];
  _count?: {
    chapters: number;
  };
  course?: {
    instructorId: string;
  };
}

export interface ModuleOrderInput {
  id: number;
  position: number;
}
