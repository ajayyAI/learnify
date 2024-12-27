export type Role = 'USER' | 'ADMIN' | 'INSTRUCTOR';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface Session {
  user: Pick<User, 'id' | 'name' | 'role'>;
  accessToken: string;
  refreshToken: string;
  [key: string]: unknown; // Add index signature for JWTPayload compatibility
}

// Safe client-side session without sensitive tokens
export interface ClientSession {
  user: Pick<User, 'id' | 'name' | 'role'>;
  accessToken: string;
}

export interface Tokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface LoginResponseData {
  message: string;
  user: User;
  tokens: Tokens;
}

export interface RegisterResponseData {
  message: string;
  userId: string;
  email: string;
}

export type RefreshResponseData = {
  message: string;
  tokens: Tokens;
};
