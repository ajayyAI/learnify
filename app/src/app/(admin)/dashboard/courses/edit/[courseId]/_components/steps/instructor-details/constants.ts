import { Crown, GraduationCap, User } from 'lucide-react';
import type { BadgeVariant } from './types';

export const ROLE_CONFIG = {
  LEAD: {
    label: 'Lead Instructor',
    icon: Crown,
    color: 'text-amber-600',
    badge: 'default' as BadgeVariant,
  },
  CO_INSTRUCTOR: {
    label: 'Co-Instructor',
    icon: GraduationCap,
    color: 'text-blue-600',
    badge: 'secondary' as BadgeVariant,
  },
  TEACHING_ASSISTANT: {
    label: 'Teaching Assistant',
    icon: User,
    color: 'text-green-600',
    badge: 'outline' as BadgeVariant,
  },
} as const;

export const STATUS_CONFIG = {
  ACCEPTED: {
    label: 'Accepted',
    badge: 'default' as BadgeVariant,
  },
  INVITED: {
    label: 'Invited',
    badge: 'secondary' as BadgeVariant,
  },
  DECLINED: {
    label: 'Declined',
    badge: 'destructive' as BadgeVariant,
  },
  REMOVED: {
    label: 'Removed',
    badge: 'outline' as BadgeVariant,
  },
} as const;

export const REQUIRED_FIELDS = ['headline', 'bio', 'image'] as const;

export const SEARCH_MIN_LENGTH = 2;
export const SEARCH_DEBOUNCE_MS = 500;
