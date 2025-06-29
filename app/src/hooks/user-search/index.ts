import { searchUsers } from '@/services/user-admin-service';
import { useQuery } from '@tanstack/react-query';

export const useUserSearch = (q: string) =>
  useQuery({
    queryKey: ['user-search', q],
    queryFn: () => searchUsers(q),
    enabled: q.length >= 2,
    staleTime: 60_000,
  });
