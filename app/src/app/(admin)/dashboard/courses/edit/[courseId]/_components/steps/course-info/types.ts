export interface CourseFormData {
  title: string;
  slug: string;
  subtitle: string;
  description: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  language: string;
  category: string;
  tags: string[];
  learningObjectives: string[];
  prerequisites: string[];
  thumbnail?: File | null;
}

export interface DifficultyLevel {
  value: 'beginner' | 'intermediate' | 'advanced';
  label: string;
  description: string;
}

export interface Language {
  value: string;
  label: string;
}

export interface Category {
  value: string;
  label: string;
}
