import { useSession } from '@/hooks/session';
import { UserAvatar } from './user';

export const UserWidget = () => {
  const { user } = useSession();
  return (
    <div className="flex items-center gap-5">
      {user && (
        <UserAvatar
          image={user.image}
          name={user.name}
          isAdmin={user.role === 'ADMIN'}
        />
      )}
    </div>
  );
};
