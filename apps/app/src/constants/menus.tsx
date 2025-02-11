import {
  About,
  CreditCard,
  Home,
} from '@/icons';
import type { JSX } from 'react';

export type MenuProps = {
  id: number;
  label: string;
  icon: JSX.Element;
  path: string;
  section?: boolean;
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
    icon: <CreditCard />,
    path: '/courses',
  },
  {
    id: 1,
    label: 'About',
    icon: <About />,
    path: '/about',
  },
];
