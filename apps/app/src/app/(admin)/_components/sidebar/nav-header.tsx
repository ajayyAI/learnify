'use client';

import { LearnifyLogo } from '@/icons';
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@learnify/design-system/components/ui/sidebar';
import { useRouter } from 'next/navigation';

export function NavHeader() {
  const router = useRouter();

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          size="lg"
          className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
          onClick={() => router.push('/courses')}
        >
          <div className="flex aspect-square size-8 cursor-pointer items-center justify-center rounded-lg text-sidebar-primary-foreground">
            <LearnifyLogo />
          </div>
          <div className="grid flex-1 text-left text-sm leading-tight">
            <span className="truncate font-semibold">LEARNIFY</span>
          </div>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
