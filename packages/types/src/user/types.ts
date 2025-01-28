export type TUser = {
  id: string;
  email: string;
  name: string;
  role: string;
  emailVerified: Date;
  image?: string;
  instructorProfile: {
    id: string;
    fullName: string;
    headline: string;
    biography: string;
    yearsOfExperience: number;
    qualification: string;
  };
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: Date;
};

// Core Enums
export enum UserRole {
  ADMIN = 'ADMIN',
  INSTRUCTOR = 'INSTRUCTOR',
  USER = 'USER',
}
