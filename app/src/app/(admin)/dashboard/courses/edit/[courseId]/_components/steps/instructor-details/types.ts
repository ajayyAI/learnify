// Types based on the existing instructor types
export type CourseInstructorEntry = {
  instructorId: string;
  status: 'INVITED' | 'ACCEPTED' | 'DECLINED' | 'REMOVED';
  acceptedAt?: string | null;
  isFeatured?: boolean;
  displayOrder?: number;
  instructor: {
    id: string;
    name: string;
    email: string;
    image?: string | null;
    bio?: string | null;
    headline?: string | null;
    socialLinks?: { [key: string]: string | undefined };
    website?: string | null;
  };
};

export type InstructorUser = {
  id: string;
  name: string;
  email: string;
  image?: string;
  bio?: string;
  headline?: string;
  socialLinks?: Record<string, string>;
  website?: string;
};

export interface InstructorCardProps {
  entry: CourseInstructorEntry;
  isRemoving: boolean;
  removeInstructor: (id: string) => void;
}

export interface CurrentInstructorListProps {
  instructorList: CourseInstructorEntry[];
  isRemoving: boolean;
  removeInstructor: (id: string) => void;
}

export interface AddInstructorFormProps {
  courseId: string;
  existingIds: string[];
}
