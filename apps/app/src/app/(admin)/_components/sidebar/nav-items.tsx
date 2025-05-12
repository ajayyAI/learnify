'use client';

import { LEARNIFY_CONSTANTS } from '@/constants';
import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@learnify/design-system/components/ui/sidebar';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useMemo } from 'react';

/**
 * Determines if a menu item should be marked as active based on the current path
 */
function isMenuItemActive(itemPath: string, currentPath: string): boolean {
  // Exact match
  if (currentPath === itemPath) return true;

  // Special case for dashboard - only exact match
  if (itemPath === '/dashboard') return false;

  // For other paths, check if current path starts with item path followed by /
  return currentPath.startsWith(`${itemPath}/`);
}

export function NavItems() {
  const pathname = usePathname();

  /**
   * Find the active menu item ID based on the current path
   */
  const activeItemId = useMemo(() => {
    // Find the first matching menu item
    const activeItem = LEARNIFY_CONSTANTS.adminMenu.find((item) =>
      isMenuItemActive(item.path, pathname)
    );

    return activeItem?.id;
  }, [pathname]);

  return (
    <SidebarGroup>
      <SidebarMenu>
        {LEARNIFY_CONSTANTS.adminMenu.map((item) => {
          const isActive = item.id === activeItemId;

          return (
            <SidebarMenuItem key={item.id}>
              <SidebarMenuButton
                asChild
                data-active={isActive}
                aria-current={isActive ? 'page' : undefined}
              >
                <Link href={item.path} prefetch={false}>
                  {item.icon}
                  <span className="group-data-[collapsible=icon]:hidden">
                    {item.label}
                  </span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          );
        })}
      </SidebarMenu>
    </SidebarGroup>
  );
}
