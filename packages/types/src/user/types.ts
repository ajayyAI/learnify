import type { CourseInstructor } from '../course';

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
  bio?: string;
  headline?: string;
  social: Record<string, string | undefined>;
  createdAt: string;
}
