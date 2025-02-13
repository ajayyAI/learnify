import { UserWidget } from "@/components/global/user-widget"
import { Logo } from "@/icons"

export const Navbar = () => {
  return (
    <div className='flex w-full items-center justify-between px-5 py-5'>
      <div className="flex items-center gap-2">
        <Logo />
        <p className="font-bold text-2xl">learnify</p>
      </div>
      <UserWidget />
    </div>
  );
}
