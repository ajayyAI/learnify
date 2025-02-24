import {
  About,
  BriefCaseDuoToneBlack,
  Courses,
  Dashboard,
  Home,
  Settings,
} from '@/icons';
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
    label: 'Home',
    icon: <Home />,
    path: '/',
    section: true,
  },
  {
    id: 1,
    label: 'Courses',
    icon: <Courses />,
    path: '/courses',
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
    path: '/admin',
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
    label: 'Settings',
    icon: <Settings />,
    path: '/settings',
  },
];
