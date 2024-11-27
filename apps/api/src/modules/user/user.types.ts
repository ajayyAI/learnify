export interface CreateUserData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  ip: string;
}

export interface VerificationTokenResponse {
  id: string;
  token: string;
  email: string;
}

export enum Role {
  STUDENT = "STUDENT",
  ADMIN = "ADMIN",
  INSTRUCTOR = "INSTRUCTOR",
}

export interface UserLoginAuthData {
  user: {
    id: string;
    email: string;
    password: string;
    firstName: string | null;
    lastName: string | null;
    emailVerified: Date | null;
    isTwoFactorEnabled: boolean;
    image: string | null;
    role: string;
    customVerificationTokens: Array<{
      id: string;
      token: string;
      expires: Date;
    }>;
    twoFactorTokens: Array<{
      id: string;
      token: string;
      expires: Date;
    }>;
    twoFactorConfirmation: {
      id: string;
    } | null;
  } | null;
  activeCustomVerificationToken: {
    id: string;
    token: string;
    expires: Date;
  } | null;
  activeTwoFactorToken: {
    id: string;
    token: string;
    expires: Date;
  } | null;
}
