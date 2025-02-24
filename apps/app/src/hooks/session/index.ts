interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  image: string;
}

interface Session {
  id: string;
  userId: string;
  expiresAt: string;
  ipAddress: string;
  userAgent: string;
}

interface UseSessionResult {
  user?: User;
  role?: string;
  session?: Session;
}

const sessionData = {
  user: {
    id: 'user_123456789',
    email: 'student@example.com',
    name: 'John Doe',
    role: 'ADMIN',
    image:
      'https://lh3.googleusercontent.com/-HTSXiWMnGvk/AAAAAAAAAAI/AAAAAAAAAAA/ALKGfkn8OzhkxIRkGVE7wrFMeAVX72rvAw/s128-c/photo.jpg',
  },
  session: {
    id: 'sess_abcdef123456',
    userId: 'user_123456789',
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    ipAddress: '203.0.113.42',
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ...',
  },
};

export const useSession = (): UseSessionResult => sessionData;
