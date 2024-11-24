// User-related constants and enums

export enum UserRole {
  ADMIN = "ADMIN",
  USER = "USER",
  INSTRUCTOR = "INSTRUCTOR",
}

export enum UserStatus {
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE",
  SUSPENDED = "SUSPENDED",
}

export const USER_CONSTANTS = {
  MAX_SESSION_DURATION: 24 * 60 * 60 * 1000, // 24 hours in milliseconds
  PASSWORD_MIN_LENGTH: 8,
  PASSWORD_MAX_LENGTH: 100,
} as const;
