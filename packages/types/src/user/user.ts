/**
 * User entity type definition based on Prisma schema
 */
export type User = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role: 'ADMIN' | 'INSTRUCTOR' | 'STUDENT' | 'SUPPORT';
  isActive: boolean;
  emailVerified: boolean;
  bio?: string | null;
  headline?: string | null;
  website?: string | null;
  socialLinks?: Record<string, string> | null;
  createdAt: string;
  updatedAt: string;
  // Computed fields
  enrollmentCount: number;
  coursesCreated: number;
};

export enum UserRole {
  ADMIN = 'ADMIN',
  INSTRUCTOR = 'INSTRUCTOR',
  STUDENT = 'STUDENT',
  SUPPORT = 'SUPPORT',
}
