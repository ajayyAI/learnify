import { UserAvatar } from "./user"

export const UserWidget = () => {
  return (
    <div className='hidden items-center gap-5 md:flex'>
      <UserAvatar />
    </div>
  )
}
