import {
  About,
  BriefCaseDuoToneBlack,
  CheckBadge,
  Courses,
  Dashboard,
  Profile,
} from '@/icons';
import {
  BookOpen,
  Contact,
  CreditCard,
  Grid,
  HeadphonesIcon,
  HomeIcon,
  Star,
  Users,
} from 'lucide-react';
import type { JSX } from 'react';

export type MenuProps = {
  id: number;
  label: string;
  icon: JSX.Element;
  path: string;
  section?: boolean;
  isAdmin?: boolean;
};

export type GroupMenuProps = {
  id: number;
  label: string;
  icon: JSX.Element;
  path: string;
};

export const LANDING_PAGE_MENU: MenuProps[] = [
  {
    id: 0,
    label: 'Courses',
    icon: <Courses />,
    path: '/courses',
  },
  {
    id: 1,
    label: 'Contact',
    icon: <Contact />,
    path: '/contact',
  },
  {
    id: 2,
    label: 'About',
    icon: <About />,
    path: '/about',
  },
];

export const USER_WIDGET_MENU: MenuProps[] = [
  {
    id: 0,
    label: 'Admin Panel',
    icon: <Dashboard />,
    path: '/dashboard',
    isAdmin: true,
  },
  {
    id: 1,
    label: 'Enrolled courses',
    icon: <BriefCaseDuoToneBlack />,
    path: '/enrolled-courses',
  },
  {
    id: 2,
    label: 'Certificates',
    icon: <CheckBadge />,
    path: '/certificates',
  },
  {
    id: 3,
    label: 'Account',
    icon: <Profile />,
    path: '/account',
  },
];

export const ADMIN_MENU: MenuProps[] = [
  {
    id: 0,
    label: 'Dashboard',
    icon: <HomeIcon />,
    path: '/dashboard',
  },
  {
    id: 1,
    label: 'Courses',
    icon: <BookOpen />,
    path: '/dashboard/courses',
  },
  {
    id: 2,
    label: 'Users',
    icon: <Users />,
    path: '/dashboard/users',
  },
  {
    id: 3,
    label: 'Reviews',
    icon: <Star />,
    path: '/dashboard/reviews',
  },
  {
    id: 4,
    label: 'Categories',
    icon: <Grid />,
    path: '/dashboard/categories',
  },
  {
    id: 5,
    label: 'Enrollments',
    icon: <CreditCard />,
    path: '/dashboard/enrollments',
  },
  {
    id: 6,
    label: 'Support',
    icon: <HeadphonesIcon />,
    path: '/dashboard/support',
  },
];
