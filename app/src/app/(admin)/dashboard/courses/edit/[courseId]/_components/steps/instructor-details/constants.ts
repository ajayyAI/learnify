import type { BadgeVariant } from './types';

export const ROLE_CONFIG = {
  LEAD: {
    label: 'Lead Instructor',
    emoji: '👑',
    badge: 'default' as BadgeVariant,
  },
  CO_INSTRUCTOR: {
    label: 'Co-Instructor',
    emoji: '🎓',
    badge: 'secondary' as BadgeVariant,
  },
  TEACHING_ASSISTANT: {
    label: 'Teaching Assistant',
    emoji: '👨‍🏫',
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
