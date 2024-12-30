export interface Chapter {
  id: number;
  title: string;
  description?: string;
  isPreview: boolean;
  moduleId: number;
  order: number;
}

export interface Module {
  id: number;
  title: string;
  description?: string;
  courseId: string;
  order: number;
  chapters: Chapter[];
}
