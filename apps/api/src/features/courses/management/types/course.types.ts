import { Asset, Chapter, Course, Module } from "@prisma/client";

export type CourseWithModules = Course & {
  modules?: (Module & {
    chapters?: Chapter[];
  })[];
  thumbnail?: Asset;
  previewVideo?: Asset;
};
