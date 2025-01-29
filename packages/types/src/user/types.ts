export type CourseInstructor = {
  courseId: string;
  bio: string | null;
  title: string | null;
  featured: boolean;
};

export type TUser = {
  id: string;
  email: string;
  name: string | null;
  role: UserRole;
  emailVerified: Date | null;
  image: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: Date | null;
  courseInstructor?: CourseInstructor[];
};

export enum UserRole {
  ADMIN = 'ADMIN',
  INSTRUCTOR = 'INSTRUCTOR',
  USER = 'USER',
}

export interface InstructorSearchResult {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  role: UserRole;
  createdAt: string;
  courseInstructor?: CourseInstructor[];
}
