export enum UserRole {
  ADMIN = "ADMIN",
  INSTRUCTOR = "INSTRUCTOR",
  USER = "USER",
}

export enum AuthProvider {
  CREDENTIALS = "CREDENTIALS",
  GOOGLE = "GOOGLE",
  GITHUB = "GITHUB",
}

export type TUser = {
  name: string;
  id: string;
  email: string;
  emailVerified: Date;
  password?: string;
  image: string;
  role: string;
  createdAt: Date;
  lastLoginAt?: Date;
};
