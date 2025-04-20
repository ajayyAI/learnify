'use client';

import { LEARNIFY_CONSTANTS } from '@/constants';
import type { MenuProps } from '@/constants/menus';
import { usePathname } from 'next/navigation';
import { useMemo } from 'react';

export interface BreadcrumbItem {
  label: string;
  href: string;
  active: boolean;
}

interface AdminMenuItem extends MenuProps {
  href?: string;
  children?: AdminMenuItem[];
}

export function useBreadcrumb(): BreadcrumbItem[] {
  const pathname = usePathname();

  return useMemo(() => {
    const breadcrumbs: BreadcrumbItem[] = [
      { label: 'Home', href: '/dashboard', active: pathname === '/dashboard' },
    ];

    const pathSegments = pathname.split('/').filter(Boolean);

    let currentPath = '';
    const adminMenu =
      LEARNIFY_CONSTANTS.adminMenu as unknown as AdminMenuItem[];

    pathSegments.forEach((segment, index) => {
      currentPath += `/${segment}`;
      const isLastSegment = index === pathSegments.length - 1;

      const menuItem = findMenuItemByPath(adminMenu, currentPath);

      if (menuItem?.href === currentPath) {
        breadcrumbs.push({
          label: menuItem.label,
          href: menuItem.href,
          active: isLastSegment,
        });
      } else if (menuItem?.children) {
        const childItem = findChildMenuItemByPath(menuItem, currentPath);

        if (childItem) {
          addParentIfNeeded(breadcrumbs, menuItem);

          breadcrumbs.push({
            label: childItem.label,
            href: childItem.href || '#',
            active: isLastSegment,
          });
        }
      } else if (isLastSegment) {
        breadcrumbs.push({
          label: formatPathAsLabel(segment),
          href: currentPath,
          active: true,
        });
      }
    });

    return breadcrumbs;
  }, [pathname]);
}

function formatPathAsLabel(path: string): string {
  return path.charAt(0).toUpperCase() + path.slice(1).replace(/-/g, ' ');
}

function addParentIfNeeded(
  breadcrumbs: BreadcrumbItem[],
  menuItem: AdminMenuItem
): void {
  const parentExists = breadcrumbs.some((item) => item.href === menuItem.href);

  if (!parentExists && menuItem.href) {
    breadcrumbs.push({
      label: menuItem.label,
      href: menuItem.href,
      active: false,
    });
  }
}

function findMenuItemByPath(
  items: AdminMenuItem[],
  path: string
): AdminMenuItem | undefined {
  return items.find(
    (item) =>
      item.href === path || item.children?.some((child) => child.href === path)
  );
}

function findChildMenuItemByPath(
  parent: AdminMenuItem,
  path: string
): AdminMenuItem | undefined {
  return parent.children?.find((child) => child.href === path);
}
