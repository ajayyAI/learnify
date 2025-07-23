import type { User } from '@/types';
import type { InstructorRole, InstructorStatus } from '@/types/course';

export interface CourseInstructor {
  instructorId: string;
  status: InstructorStatus;
  role: InstructorRole;
  acceptedAt?: string | null;
  isFeatured?: boolean;
  canEdit?: boolean;
  canManageQA?: boolean;
  displayOrder?: number;
  instructor: InstructorProfile;
}

export interface InstructorProfile {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  bio?: string | null;
  headline?: string | null;
  socialLinks?: Record<string, string>;
  website?: string | null;
}

export interface UserSearchProps {
  onSelectUser: (user: User) => void;
  existingIds: string[];
}

export interface InstructorCardProps {
  instructor: CourseInstructor;
  index: number;
  onRemove: () => void;
  onUpdate: (updates: Partial<CourseInstructor>) => void;
  isRemovalBlocked?: boolean;
  blockReason?: string;
}

export interface ValidationStatusProps {
  instructorCount: number;
  invalidCount: number;
}

export type BadgeVariant = 'default' | 'secondary' | 'destructive' | 'outline';
