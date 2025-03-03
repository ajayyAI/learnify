import { useSession as useAuthSession } from '@/lib/auth-client';

export const useSession = () => {
  const { data, error, isPending } = useAuthSession();
  return {
    session: data?.session,
    user: data?.user,
    isPending,
    error,
  };
};
