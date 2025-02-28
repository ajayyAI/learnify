import { useSession as useAuthSession } from '@/lib/auth-client';

export const useSession = () => {
  const { user, session } = useAuthSession().data || {};
  return {
    session,
    user,
  };
};
