'use client';

import { LEARNIFY_CONSTANTS } from '@/constants';
import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@learnify/design-system/components/ui/sidebar';
import Link from 'next/link';

export function NavItems() {
  return (
    <SidebarGroup>
      <SidebarMenu>
        {LEARNIFY_CONSTANTS.adminMenu.map((item) => (
          <SidebarMenuItem key={item.label}>
            <SidebarMenuButton asChild>
              <Link href={item.path}>
                {item.icon}
                <span className="group-data-[collapsible=icon]:hidden">
                  {item.label}
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}
