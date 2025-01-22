import { Content } from "@prisma/client";

export interface Section {
  id: string;
  courseId: string;
  title: string;
  description?: string | null;
  position: string;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
  contents?: Content[];
}

export interface SectionWithContents extends Section {
  contents: Content[];
}

export interface ReorderSectionInput {
  id: string;
  position: string;
}
