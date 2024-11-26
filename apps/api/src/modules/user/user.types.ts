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
