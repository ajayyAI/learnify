'use client';

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { ChevronRight } from 'lucide-react';
import { usePathname } from 'next/navigation';
import React from 'react';

// Regex constants extracted for performance
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NUMBER_REGEX = /^[0-9]+$/;

// Local breadcrumb item definition to avoid name clash with imported `BreadcrumbItem`
interface NavBreadcrumbItem {
  label: string;
  href: string;
  isCurrentPage: boolean;
}

export function BreadcrumbNav() {
  const pathname = usePathname();
  const breadcrumbs = generateBreadcrumbs(pathname);

  // Don't show breadcrumbs for home page or if only one level deep
  if (breadcrumbs.length <= 1) {
    return null;
  }

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {breadcrumbs.map((item, index) => (
          <React.Fragment key={`${item.href}-${index}`}>
            <BreadcrumbItem>
              {item.isCurrentPage ? (
                <BreadcrumbPage className="text-muted-foreground">
                  {item.label}
                </BreadcrumbPage>
              ) : (
                <BreadcrumbLink
                  href={item.href}
                  className="transition-colors hover:text-foreground"
                >
                  {item.label}
                </BreadcrumbLink>
              )}
            </BreadcrumbItem>
            {index < breadcrumbs.length - 1 && (
              <BreadcrumbSeparator>
                <ChevronRight className="h-4 w-4" />
              </BreadcrumbSeparator>
            )}
          </React.Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

function generateBreadcrumbs(pathname: string): NavBreadcrumbItem[] {
  const segments = pathname.split('/').filter(Boolean);
  const breadcrumbs: NavBreadcrumbItem[] = [];

  // Handle the root dashboard case
  if (pathname === '/dashboard') {
    return []; // Don't show breadcrumbs for main dashboard
  }

  // Always start with dashboard for sub-routes
  breadcrumbs.push({
    label: 'Dashboard',
    href: '/dashboard',
    isCurrentPage: false,
  });

  // Filter out the 'dashboard' segment and process the rest
  const filteredSegments = segments.filter(
    (segment) => segment !== 'dashboard'
  );

  if (filteredSegments.length === 0) {
    return breadcrumbs;
  }

  let currentPath = '/dashboard';

  filteredSegments.forEach((segment, index) => {
    currentPath += `/${segment}`;
    const isLastSegment = index === filteredSegments.length - 1;

    const label = formatSegmentLabel(segment);

    breadcrumbs.push({
      label,
      href: currentPath,
      isCurrentPage: isLastSegment,
    });
  });

  return breadcrumbs;
}

function formatSegmentLabel(segment: string): string {
  // Handle common admin routes with proper labels
  const routeLabels: Record<string, string> = {
    dashboard: 'Dashboard',
    courses: 'Courses',
    instructors: 'Instructors',
    students: 'Students',
    analytics: 'Analytics',
    settings: 'Settings',
    profile: 'Profile',
    users: 'Users',
    reports: 'Reports',
    content: 'Content',
    media: 'Media',
    notifications: 'Notifications',
    payments: 'Payments',
    subscriptions: 'Subscriptions',
    support: 'Support',
    contact: 'Contact Messages',
    feedback: 'Feedback',
    help: 'Help',
    docs: 'Documentation',
    api: 'API',
    webhooks: 'Webhooks',
    integrations: 'Integrations',
    categories: 'Categories',
    enrollments: 'Enrollments',
    edit: 'Edit',
    create: 'Create',
    new: 'New',
  };

  // Check if we have a predefined label
  if (routeLabels[segment.toLowerCase()]) {
    return routeLabels[segment.toLowerCase()];
  }

  // Format dynamic segments (like IDs or slugs)
  if (UUID_REGEX.test(segment)) {
    return 'Details';
  }

  if (NUMBER_REGEX.test(segment)) {
    return 'Details';
  }

  // Format slug-like segments
  return segment
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
