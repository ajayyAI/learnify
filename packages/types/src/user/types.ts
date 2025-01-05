export type TUser = {
  id: string;
  email: string;
  name: string;
  role: string;
  emailVerified: Date;
  image?: string;
  instructorProfile: {
    bio: string;
    expertise: string[];
    qualification: string;
    experience: number;
  };
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: Date;
};
